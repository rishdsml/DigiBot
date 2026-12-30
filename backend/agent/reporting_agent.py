import time
import json
import anthropic
from datetime import date, datetime
from zoneinfo import ZoneInfo
from agent.query_engine import run_queries
from agent.reporting_prompts import INTENT_AGENT_PROMPT, EXPLAIN_AGENT_PROMPT
from agent.agent_pydantic import IntentOutput, QueryResult, ExplainOutput
import re

CLIENT_ID = "d1e2971e-e7c9-4bfe-8594-e73cf2ddb927"
client = anthropic.Anthropic()

with open("agent/reporting_arsenal.json") as f:
    REPORTING_ARSENAL = json.load(f)

conversation_history = []


def run_intent_agent(
    user_message: str,
    conversation_history: list[dict]
) -> dict:

    prompt = INTENT_AGENT_PROMPT.format(
        current_date=datetime.now(ZoneInfo("Asia/Kolkata")).date().isoformat(),
        conversation_history=json.dumps(conversation_history, indent=2),
        user_message=user_message
    )

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1500,
        system=prompt,
        messages=[
            {"role": "user", "content": "Interpret the request and return structured output."}
        ]
    )

    raw = response.content[0].text.strip()
    raw = raw.replace("```json", "").replace("```", "").strip()

    return json.loads(raw)

def clean_text(text: str) -> str:
    # Remove escaped quotation marks
    text = text.replace('\\"', '')

    # Remove quotation marks surrounding entity names
    text = re.sub(r"""(["'])(.*?)\1""", r"\2", text)

    # Normalize whitespace
    text = re.sub(r'\s+', ' ', text).strip()

    return text


def clean_explain_output(output: ExplainOutput) -> ExplainOutput:
    return ExplainOutput(
        analysis=[clean_text(x) for x in output.analysis],
        recommendations=[clean_text(x) for x in output.recommendations],
        suggested_questions=[clean_text(x) for x in output.suggested_questions]
    )


def run_explain_agent(intent: IntentOutput) -> ExplainOutput:

    prompt = EXPLAIN_AGENT_PROMPT.format(
        question=intent.question,
        query_result=json.dumps(
            [result.model_dump() for result in intent.query_result],
            indent=2,
            default=str
        )
    )

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1000,
        system=prompt,
        messages=[
            {"role": "user", "content": "Analyse the provided data and return structured output."}
        ]
    )

    raw = response.content[0].text.strip()
    raw = raw.replace("```json", "").replace("```", "").strip()

    explain_output = ExplainOutput.model_validate_json(raw)

    return clean_explain_output(explain_output)


def run_reporting_agent(
    user_message: str,
    conversation_history: list[dict]
):

    start_time = time.perf_counter()

    print("Running intent agent...")

    raw_intent = run_intent_agent(
        user_message,
        conversation_history
    )

    intent = IntentOutput.model_validate(raw_intent)

    print(f"Intent: {intent.question}")
    print(f"Selected queries: {intent.queries}")

    queries = []

    for query_spec in intent.queries:

        query_def = next(
            q for q in REPORTING_ARSENAL
            if q["name"] == query_spec.query_id
        )

        params = {
            **query_spec.params,
            "client_id": CLIENT_ID
        }

        queries.append({
            "query_id": query_spec.query_id,
            "query": query_def["query"],
            "params": params
        })

    print(f"Executing {len(queries)} queries...")

    results = run_queries(queries)

    for query_spec, result in zip(intent.queries, results):
        result["params"] = query_spec.params

    intent.query_result = [
        QueryResult.model_validate(result)
        for result in results
    ]

    print("Running explain agent...")

    explain_output = run_explain_agent(intent)

    print("Explain Agent output:")
    print(explain_output.model_dump_json(indent=2))

    conversation_history.append({
        "question": intent.question,
        "response": explain_output.model_dump()
    })

    del conversation_history[:-3] 

    execution_time = time.perf_counter() - start_time

    print(f"Conversation history: {len(conversation_history)} turns")
    print(f"Total execution time: {execution_time:.2f} seconds")

    return explain_output.model_dump()


if __name__ == "__main__":

    while True:

        user_message = input("\nYou: ").strip()

        if user_message.lower() in ["exit", "quit"]:
            break

        if not user_message:
            continue

        report = run_reporting_agent(
            user_message,
            conversation_history
        )

        print("\nVecto:")
        print(report.model_dump_json(indent=2))
