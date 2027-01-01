from functools import lru_cache
import json
from pathlib import Path
import re

TRANSLATIONS_DIR = (
    Path(__file__).resolve().parents[2]
    / "shared"
    / "translations"
    / "messages"
).resolve()

_LOCALE_RE = re.compile(r"^[a-z]{2}(?:-[A-Za-z0-9]+)?$")


@lru_cache(maxsize=64)
def _load_json(path_str: str) -> dict:
    with Path(path_str).open(encoding="utf-8") as file:
        data = json.load(file)
    if not isinstance(data, dict):
        raise ValueError(f"Expected JSON object in {path_str}")
    return data


def _resolve_locale_file(locale: str, base_dir: Path) -> Path:
    normalized = locale.strip().replace("_", "-")
    if not _LOCALE_RE.match(normalized):
        normalized = "en"

    candidates = [normalized]
    if "-" in normalized:
        candidates.append(normalized.split("-", 1)[0])
    if "en" not in candidates:
        candidates.append("en")

    for code in candidates:
        candidate = (base_dir / f"{code}.json").resolve()
        if candidate.parent == base_dir and candidate.is_file():
            return candidate

    raise FileNotFoundError(f"No translation file found in {base_dir}")


def get_translations(locale: str) -> dict:
    path = _resolve_locale_file(locale, TRANSLATIONS_DIR)
    # Return a copy if callers ever mutate the dict in-place
    return dict(_load_json(str(path)))

def get_notification_message(
    locale: str,
    category: str,
    key: str,
    **kwargs,
) -> str:
    translations = get_translations(locale)
    english = get_translations("en")

    messages = translations.get(category, {}).get("PushNotifications", {})
    fallback_messages = english.get(category, {}).get("PushNotifications", {})

    template = messages.get(key) or fallback_messages.get(key)

    if template is None:
        raise KeyError(
            f"Missing notification translation: {category}.PushNotifications.{key}"
        )

    return template.format(**kwargs)