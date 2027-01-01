from app.parse import parse_resume

from .conftest import HEADERS

SAMPLE = """Asha Rao
Backend Developer
asha@example.com | +91 98765 43210 | linkedin.com/in/asha
Pune, Maharashtra
PROFESSIONAL SUMMARY
Developer who builds APIs
with Node.js.
EXPERIENCE
Software Engineer\tJan 2024 - Present
Acme Labs
• Built a billing API used by
two teams.
• Cut build time by 40%
Intern at Beta Corp\t06/2023 - 12/2023
• Wrote tests
PROJECTS
Resume Builder | React
• Added PDF import
EDUCATION
Bachelor of Engineering in Computer Science\t2024
Pune Institute of Technology, CGPA: 8.4/10
SKILLS
Languages: Python, JavaScript | Docker
"""


def test_sorts_a_resume_into_fields():
    r = parse_resume(SAMPLE)
    assert r["personal_info"] == {
        "full_name": "Asha Rao", "profession": "Backend Developer", "email": "asha@example.com",
        "phone": "+91 98765 43210", "linkedin": "linkedin.com/in/asha", "location": "Pune, Maharashtra"}
    assert r["professional_summary"] == "Developer who builds APIs with Node.js."
    first, second = r["experience"]
    assert (first["position"], first["company"], first["start_date"], first["is_current"]) == (
        "Software Engineer", "Acme Labs", "2024-01", True)
    assert first["description"] == "Built a billing API used by two teams.\nCut build time by 40%"
    assert (second["position"], second["company"], second["end_date"]) == ("Intern", "Beta Corp", "2023-12")
    assert r["project"] == [{"name": "Resume Builder", "type": "React", "description": "Added PDF import"}]
    edu = r["education"][0]
    assert (edu["field"], edu["gpa"], edu["graduation_date"]) == ("Computer Science", "8.4/10", "")
    assert edu["institution"].startswith("Pune Institute")
    assert r["skills"] == ["Python", "JavaScript", "Docker"]


def test_unrelated_text_gives_empty_sections():
    r = parse_resume("hello world")
    assert r["experience"] == [] and r["skills"] == []


def test_endpoint_needs_the_key(client):
    assert client.post("/v1/parse", json={"text": SAMPLE}).status_code == 401
    assert client.post("/v1/parse", json={"text": SAMPLE}, headers=HEADERS).status_code == 200
