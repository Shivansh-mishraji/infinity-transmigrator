"""Render stable requirement references from the unchanged project specification."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
source = (root / "PROJECT_SPEC.md").read_text()
lines = [
    "# Implementation backlog",
    "",
    "Each requirement links to its source. Release acceptance requires evidence for all applicable rows.",
    "Partial delivery and the next implementation task are tracked in staging order in DEVELOPMENT_STATUS.md.",
]
section = 0
group = ""
intro = ""
sequence = 0
for line_number, line in enumerate(source.splitlines(), 1):
    heading = re.match(r"^## (\d+)\. (.+)$", line)
    if heading:
        section = int(heading.group(1))
        sequence = 0
        group = heading.group(2)
        lines.extend(["", f"## {section}. {group}", ""])
        continue
    if not section or not line:
        continue
    if line.startswith("### "):
        group = line[4:]
        lines.extend(["", line, ""])
        intro = ""
        continue
    if line.endswith(":"):
        intro = line[:-1]
        lines.extend(["", f"**{intro}**", ""])
        continue
    bullet = re.sub(r"^(?:- |\d+\. )", "", line)
    sequence += 1
    reference = f"[REQ-{section:02d}-{sequence:03d}](PROJECT_SPEC.md#L{line_number})"
    subject = bullet.rstrip(".")
    if bullet != line:
        context = intro or group
        if section in (1, 2, 20, 24, 25, 26, 27, 30, 31, 32):
            acceptance = f"Record verifiable evidence for **{subject}** under {context.lower()}."
        else:
            acceptance = f"Demonstrate **{subject}** in the applicable {group.lower()} flow and record the observed result."
    else:
        intro = ""
        acceptance = f"Verify and record that the delivered work satisfies this rule. {line}"
    lines.append(f"- {reference} {acceptance}")

target = root / "TASKS.md"
marker = "\n## Checkpoint 03 verification overlay\n"
overlay = target.read_text().partition(marker)[2] if target.exists() else ""
target.write_text("\n".join(lines) + "\n" + (marker + overlay if overlay else ""))
