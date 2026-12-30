
"""create search_terms_daily table

Revision ID: 0006_search_terms_daily
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "0006_search_terms_daily"
down_revision = "0005_keywords_daily"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "search_terms_daily",

        # Identity
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("client_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),

        # Campaign and Ad Group
        sa.Column("campaign_id", sa.Text(), nullable=False),
        sa.Column("campaign_name", sa.Text(), nullable=False),
        sa.Column("ad_group_id", sa.Text(), nullable=False),
        sa.Column("ad_group_name", sa.Text(), nullable=False),

        # Search Term
        sa.Column("search_term", sa.Text(), nullable=False),
        sa.Column("targeting_status", sa.Text(), nullable=True),

        # Triggering Keyword
        sa.Column("criterion_id", sa.Text(), nullable=True),
        sa.Column("keyword_text", sa.Text(), nullable=True),
        sa.Column("keyword_match_type", sa.Text(), nullable=True),
        sa.Column("search_term_match_type", sa.Text(), nullable=True),

        # Raw Performance Metrics
        sa.Column(
            "impressions",
            sa.BigInteger(),
            nullable=False,
            server_default=sa.text("0"),
        ),
        sa.Column(
            "clicks",
            sa.BigInteger(),
            nullable=False,
            server_default=sa.text("0"),
        ),
        sa.Column(
            "cost",
            sa.Numeric(12, 2),
            nullable=False,
            server_default=sa.text("0"),
        ),
        sa.Column(
            "conversions",
            sa.Numeric(12, 2),
            nullable=False,
            server_default=sa.text("0"),
        ),
        sa.Column(
            "conversion_value",
            sa.Numeric(12, 2),
            nullable=False,
            server_default=sa.text("0"),
        ),
        sa.Column(
            "all_conversions",
            sa.Numeric(12, 2),
            nullable=False,
            server_default=sa.text("0"),
        ),
        sa.Column(
            "all_conversion_value",
            sa.Numeric(12, 2),
            nullable=False,
            server_default=sa.text("0"),
        ),

        # Derived Metrics
        sa.Column("ctr", sa.Numeric(8, 4), nullable=True),
        sa.Column("cpc", sa.Numeric(12, 2), nullable=True),
        sa.Column("cvr", sa.Numeric(8, 4), nullable=True),
        sa.Column("cpa", sa.Numeric(12, 2), nullable=True),
        sa.Column("roas", sa.Numeric(8, 4), nullable=True),

        # Metadata
        sa.Column(
            "last_checked",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # Indexes
    op.create_index(
        "ix_search_terms_daily_client_date",
        "search_terms_daily",
        ["client_id", "date"],
    )

    op.create_index(
        "ix_search_terms_daily_client_campaign_date",
        "search_terms_daily",
        ["client_id", "campaign_id", "date"],
    )

    op.create_index(
        "ix_search_terms_daily_client_ad_group_date",
        "search_terms_daily",
        ["client_id", "ad_group_id", "date"],
    )


def downgrade():
    op.drop_index(
        "ix_search_terms_daily_client_ad_group_date",
        table_name="search_terms_daily",
    )
    op.drop_index(
        "ix_search_terms_daily_client_campaign_date",
        table_name="search_terms_daily",
    )
    op.drop_index(
        "ix_search_terms_daily_client_date",
        table_name="search_terms_daily",
    )
    op.drop_table("search_terms_daily")
