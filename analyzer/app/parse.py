"""Rule-based sorting of resume text into the builder's fields. Copies what is there; never invents."""
import re

MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split()
_MONTH = r"(?:jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?"
_DATE = rf"(?:{_MONTH}[\s,'’]*\d{{4}}|\d{{1,2}}/\d{{4}}|(?:19|20)\d{{2}}(?:-\d{{2}})?)"
_RANGE = re.compile(rf"\(?\b({_DATE})(?:\s*(?:-|–|—|\bto\b)\s*({_DATE}|present|current|now|ongoing))?\)?", re.I)
_BULLET = re.compile(r"^\s*(?:[•·▪●◦‣*>]|[-–—]\s)\s*")
_SPLIT = re.compile(r"\t+|\s+[|•·—–]\s+|\s+-\s+|\s+at\s+|\s*\|\s*")
_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_PHONE = re.compile(r"\+?\(?\d[\d\s().-]{7,}\d")
_URL = re.compile(r"(?:https?://|www\.)[^\s|,]+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|in|io|dev|me|net|org)(?:/[^\s|,]*)?", re.I)
_ROLE = re.compile(r"engineer|developer|intern|manager|analyst|designer|lead|consultant|assistant|associate|"
                   r"architect|scientist|officer|executive|trainee|teacher|specialist", re.I)
_DEGREE = re.compile(r"\b(?:b\.?\s?tech|m\.?\s?tech|bachelor|master|b\.?\s?sc|m\.?\s?sc|b\.?\s?e\b|bca|mca|bba|mba|"
                     r"diploma|ph\.?\s?d|hsc|ssc|class (?:x|xii|10|12))", re.I)
_SCHOOL = re.compile(r"university|college|institute|school|academy|polytechnic|vidyalaya", re.I)
_GPA = re.compile(r"(?:c?gpa|sgpa|percentage|score)\s*[:\-]?\s*(\d+(?:\.\d+)?\s*%?(?:\s*/\s*\d+(?:\.\d+)?)?)", re.I)

HEADINGS = {
    "summary": "summary professionalsummary careersummary profile professionalprofile objective careerobjective about aboutme",
    "experience": "experience workexperience professionalexperience employment employmenthistory workhistory internships internshipexperience",
    "education": "education academicbackground educationalqualifications academics",
    "project": "projects personalprojects academicprojects keyprojects selectedprojects",
    "skills": "skills technicalskills coreskills keyskills corecompetencies skillsandtools technologies",
    "other": "certifications certificates achievements awards languages interests hobbies publications references "
             "activities extracurricularactivities volunteering courses contact links",
}
_HEADING = {word: section for section, words in HEADINGS.items() for word in words.split()}


def _sections(text: str) -> dict[str, list[str]]:
    out: dict[str, list[str]] = {"header": []}
    current = "header"
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        key = _HEADING.get(re.sub(r"[^a-z]", "", line.lower().replace("&", "and")))
        if key and len(line) < 60:
            current = key
            out.setdefault(current, [])
        else:
            out[current].append(line)
    return out


def _month(value: str | None) -> str:
    """YYYY-MM for the builder's month fields. A year alone stays empty rather than guessing a month."""
    value = (value or "").lower()
    if m := re.fullmatch(r"(\d{4})-(\d{2})", value):
        return value
    if m := re.fullmatch(r"(\d{1,2})/(\d{4})", value):
        return f"{m[2]}-{int(m[1]):02d}" if 1 <= int(m[1]) <= 12 else ""
    name, year = value[:3], re.search(r"\d{4}", value)
    return f"{year[0]}-{MONTHS.index(name) + 1:02d}" if name in MONTHS and year else ""


def _parts(line: str) -> list[str]:
    return [p.strip(" ,()|-–—") for p in _SPLIT.split(line) if p.strip(" ,()|-–—")]


def _join(lines: list[str]) -> str:
    """One bullet per line. A line starting in lower case continues the previous one."""
    out: list[str] = []
    for line in lines:
        text = _BULLET.sub("", line).replace("\t", " ").strip()
        if out and not _BULLET.match(line) and text[:1].islower():
            out[-1] += " " + text
        elif text:
            out.append(text)
    return "\n".join(out)


def _title_like(line: str) -> bool:
    return not _BULLET.match(line) and len(line) < 90 and not line.endswith(".") and not line[:1].islower()


def _experience(lines: list[str]) -> list[dict]:
    dated = [i for i, line in enumerate(lines) if _RANGE.search(line) and not _BULLET.match(line)]
    if not dated:
        head = [line for line in lines[:1] if _title_like(line)]
        lines_left = lines[len(head):]
        return [_job(head, None, lines_left)] if lines else []
    heads = []  # (first line, line after the header, header text, date match)
    floor = 0
    for i in dated:
        match = _RANGE.search(lines[i])
        rest = (lines[i][:match.start()] + lines[i][match.end():]).strip(" \t|,-–—")
        start, end, head = i, i + 1, [rest] if rest else []
        wanted = 2 - len(_parts(rest))
        while wanted > 0 and start > floor and _title_like(lines[start - 1]):
            start -= 1
            head.insert(0, lines[start])
            wanted -= len(_parts(lines[start]))
        while wanted > 0 and end < len(lines) and end not in dated and _title_like(lines[end]):
            head.append(lines[end])
            wanted -= len(_parts(lines[end]))
            end += 1
        heads.append((start, end, head, match))
        floor = end
    stops = [h[0] for h in heads[1:]] + [len(lines)]
    return [_job(head, match, lines[end:stop]) for (_, end, head, match), stop in zip(heads, stops)]


def _job(head: list[str], match, body: list[str]) -> dict:
    parts = [p for line in head for p in _parts(line)]
    position = next((p for p in parts if _ROLE.search(p)), parts[0] if parts else "")
    company = next((p for p in parts if p != position), "")
    until = (match[2] or "").lower() if match else ""
    current = until in ("present", "current", "now", "ongoing")
    return {"position": position[:200], "company": company[:200], "start_date": _month(match[1]) if match else "",
            "end_date": "" if current else _month(until), "is_current": current, "description": _join(body)[:5000]}


def _projects(lines: list[str]) -> list[dict]:
    found: list[tuple[str, list[str]]] = []
    for line in lines:
        starts = _title_like(line) and len(line) < 70 and (not found or found[-1][1])
        if starts or not found:
            found.append((line, []))
        else:
            found[-1][1].append(line)
    out = []
    for title, body in found:
        parts = _parts(_RANGE.sub("", title)) or [title]
        out.append({"name": parts[0][:200], "type": ", ".join(parts[1:])[:100], "description": _join(body)[:5000]})
    return out


def _education(lines: list[str]) -> list[dict]:
    out: list[dict] = []
    entry: dict = {}
    for line in lines:
        gpa = _GPA.search(line)
        dates = _RANGE.search(line)
        text = _GPA.sub("", _RANGE.sub("", line))
        for part in _parts(_BULLET.sub("", text)):
            kind = "degree" if _DEGREE.search(part) else "institution" if _SCHOOL.search(part) else None
            if not kind:
                continue
            if kind in entry:
                out.append(entry)
                entry = {}
            if kind == "degree" and " in " in part:
                part, entry["field"] = part.split(" in ", 1)
            entry[kind] = part[:200]
        if gpa:
            entry["gpa"] = gpa[1].strip()[:20]
        if dates:
            entry["graduation_date"] = _month(dates[2] or dates[1])
    if entry:
        out.append(entry)
    return out


def _personal(lines: list[str]) -> dict:
    text = "\n".join(lines)
    info: dict[str, str] = {}
    if m := _EMAIL.search(text):
        info["email"] = m[0][:254]
    without_email = _EMAIL.sub(" ", text)
    for url in _URL.findall(without_email):
        info.setdefault("linkedin" if "linkedin." in url.lower() else "website", url[:300])
    for m in _PHONE.finditer(_URL.sub(" ", without_email)):
        if 10 <= len(re.sub(r"\D", "", m[0])) <= 15:
            info["phone"] = m[0].strip()[:50]
            break
    plain = [p for line in lines for p in _parts(line)
             if not (_EMAIL.search(p) or _URL.search(p) or re.search(r"\d", p) or ":" in p)]
    if location := next((p for p in plain[1:] if re.fullmatch(r"[A-Za-z .]+,\s*[A-Za-z .]+", p)), None):
        info["location"] = location[:200]
        plain.remove(location)
    for key, value in zip(("full_name", "profession"), plain):
        info[key] = value[:200]
    return info


def _skills(lines: list[str]) -> list[str]:
    seen: dict[str, str] = {}
    for line in lines:
        line = re.sub(r"^[^:,]{2,30}:", "", _BULLET.sub("", line))  # "Languages: Python, Go"
        for skill in re.split(r"[,|;•·\t]", line):
            skill = skill.strip(" .")
            if 0 < len(skill) <= 100:
                seen.setdefault(skill.lower(), skill)
    return list(seen.values())[:100]


def parse_resume(text: str) -> dict:
    s = _sections(text)
    return {
        "personal_info": _personal(s["header"]),
        "professional_summary": " ".join(s.get("summary", [])).replace("\t", " ")[:5000],
        "skills": _skills(s.get("skills", [])),
        "experience": _experience(s.get("experience", []))[:50],
        "project": _projects(s.get("project", []))[:50],
        "education": _education(s.get("education", []))[:50],
    }
