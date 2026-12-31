from .conftest import analyze_bullets


def review(client, text):
    return analyze_bullets(client, summary=text)["summary_review"]


def test_no_summary_means_no_review(client):
    assert review(client, "   ") is None


def test_flags_wording_length_and_missing_figure(client):
    text = "I am a developer. Responsible for web apps."
    found = review(client, text)["findings"]
    assert {f["rule_id"] for f in found} == {"first_person", "weak_verb", "too_short", "missing_metric"}
    for f in found:
        if e := f["evidence"]:
            assert text[e["start"]:e["end"]] == e["matched"]


def test_clear_summary_has_no_findings(client):
    text = ("Backend developer with 3 years of experience building Node.js and Python services. "
            "Seeking a role focused on reliable APIs and practical language processing.")
    assert review(client, text)["findings"] == []
