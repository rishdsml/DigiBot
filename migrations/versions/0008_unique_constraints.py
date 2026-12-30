"""add unique constraints to search_terms_daily and ads_daily

Revision ID: 0008_unique_constraints
"""

from alembic import op

revision = "0008_unique_constraints"
down_revision = "0007_ads_daily"
branch_labels = None
depends_on = None


def upgrade():
    op.create_unique_constraint(
        "uq_search_terms_daily",
        "search_terms_daily",
        ["client_id", "date", "ad_group_id", "search_term", "criterion_id", "search_term_match_type"]
    )

    op.create_unique_constraint(
        "uq_ads_daily",
        "ads_daily",
        ["client_id", "ad_id", "date"]
    )


def downgrade():
    op.drop_constraint("uq_search_terms_daily", "search_terms_daily")
    op.drop_constraint("uq_ads_daily", "ads_daily")