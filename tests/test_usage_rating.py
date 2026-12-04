from backend.db.models import (
    fetch_usage_rating,
    get_session_factory,
    upsert_usage_rating,
)


def test_usage_rating_upsert_replaces_the_same_sample(tmp_path):
    factory = get_session_factory(f"sqlite:///{tmp_path / 'ratings.db'}")

    with factory() as session:
        first = upsert_usage_rating(
            session,
            sample_id="sampleA",
            job_id="job-1",
            ease=3,
            clarity=4,
            overall=5,
            comment="clear reports",
        )
        first_id = first.id

    with factory() as session:
        second = upsert_usage_rating(
            session,
            sample_id="sampleA",
            job_id="job-1",
            ease=2,
            clarity=2,
            overall=3,
            comment=None,
        )
        assert second.id == first_id
        assert second.ease == 2
        assert second.comment is None

        stored = fetch_usage_rating(session, "sampleA", "job-1")
        assert stored is not None
        assert stored.overall_score == 3
        # Opening the sample later, without the job id, still finds this score.
        later = fetch_usage_rating(session, "sampleA", None)
        assert later is not None
        assert later.id == first_id
        assert fetch_usage_rating(session, "sampleA", "other-job") is None
