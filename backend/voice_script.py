"""Read the script's fixed, non-personalised phrases for TTS caching."""
import re
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent.parent / "prompts/arjun-script.md"


def fixed_lines() -> set[str]:
    lines = set()
    for row in SCRIPT.read_text(encoding="utf-8").splitlines():
        match = re.match(r'^\|\s*((?:F|V|R|H)\d{2}|T0[1256])\s*\|.*?\|\s*"([^"<>]+)"', row)
        if match:
            lines.add(match.group(2))
    return lines
