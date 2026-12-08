"""Small helpers for reading request bodies safely."""

from flask import request


def json_object() -> dict:
    """Return the JSON body as a dict, or an empty dict for anything else.

    ``request.get_json`` may return a list, a string or ``None`` when the
    client sends malformed JSON, so endpoints must never assume a mapping.
    """
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}
