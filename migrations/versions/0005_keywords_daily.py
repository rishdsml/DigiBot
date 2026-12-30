
"""create keywords_daily table

Revision ID: 0005_keywords_daily
Revises: 0004_ad_groups_daily
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "0005_keywords_daily"
down_revision = "0004_ad_groups_daily"
branch_labels = None
depends_on = None


def upgrade():

    op.create_table(
        "keywords_daily",

        # Identity
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()")
        ),

        sa.Column(
            "client_id",
            postgresql.UUID(as_uuid=True),
            nullable=False
        ),

        sa.Column("date", sa.Date(), nullable=False),

        # Hierarchy
        sa.Column("campaign_id", sa.Text(), nullable=False),
        sa.Column("campaign_name", sa.Text(), nullable=False),

        sa.Column("ad_group_id", sa.Text(), nullable=False),
        sa.Column("ad_group_name", sa.Text(), nullable=False),

        # Keyword identity
        sa.Column("criterion_id", sa.Text(), nullable=False),
        sa.Column("keyword_text", sa.Text(), nullable=False),
        sa.Column("match_type", sa.Text(), nullable=True),

        # Status
        sa.Column("status", sa.Text(), nullable=True),
        sa.Column("approval_status", sa.Text(), nullable=True),
        sa.Column(
            "is_negative",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false")
        ),

        # Bidding
        sa.Column("cpc_bid", sa.Numeric(12, 2), nullable=True),

        # Quality
        sa.Column("quality_score", sa.SmallInteger(), nullable=True),
        sa.Column("expected_ctr", sa.Text(), nullable=True),
        sa.Column("ad_relevance", sa.Text(), nullable=True),
        sa.Column("landing_page_experience", sa.Text(), nullable=True),

        # Raw performance
        sa.Column(
            "impressions",
            sa.BigInteger(),
            nullable=False,
            server_default=sa.text("0")
        ),
        sa.Column(
            "clicks",
            sa.BigInteger(),
            nullable=False,
            server_default=sa.text("0")
        ),
        sa.Column(
            "cost",
            sa.Numeric(12, 2),
            nullable=False,
            server_default=sa.text("0")
        ),
        sa.Column(
            "conversions",
            sa.Numeric(12, 2),
            nullable=False,
            server_default=sa.text("0")
        ),
        sa.Column(
            "conversion_value",
            sa.Numeric(12, 2),
            nullable=False,
            server_default=sa.text("0")
        ),
        sa.Column("all_conversions", sa.Numeric(12, 2), nullable=False, server_default=sa.text("0")),
        sa.Column("all_conversion_value", sa.Numeric(12, 2), nullable=False, server_default=sa.text("0")),

        # Derived metrics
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
            server_default=sa.func.now()
        ),

        # Uniqueness
        sa.UniqueConstraint(
            "client_id",
            "criterion_id",
            "date",
            name="uq_keywords_daily_client_criterion_date"
        )
    )

    op.create_index(
        "ix_keywords_daily_client_date",
        "keywords_daily",
        ["client_id", "date"]
    )

    op.create_index(
        "ix_keywords_daily_campaign_date",
        "keywords_daily",
        ["client_id", "campaign_id", "date"]
    )


def downgrade():

    op.drop_index(
        "ix_keywords_daily_campaign_date",
        table_name="keywords_daily"
    )

    op.drop_index(
        "ix_keywords_daily_client_date",
        table_name="keywords_daily"
    )

    op.drop_table("keywords_daily")
