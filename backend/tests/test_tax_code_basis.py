"""A tax-code change whose basis contradicts its own code."""
from __future__ import annotations

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient


def _employee_id(client: TestClient, auth_headers: dict[str, str]) -> str:
    unique_number = uuid4().int % 1_000_000
    response = client.post(
        "/api/v1/employees",
        json={
            "first_name": "Basis",
            "last_name": "Check",
            "email": f"basis-{uuid4().hex[:10]}@example.com",
            "national_insurance_number": f"AB{unique_number:06d}C",
            "tax_code": "1257L",
            "employment_start_date": "2026-04-06",
        },
        headers=auth_headers,
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


def _tax_code_change(
    client: TestClient,
    auth_headers: dict[str, str],
    tax_code: str,
    tax_basis: str | None,
) -> dict[str, object]:
    # After the start date, where creating the employee already recorded 1257L.
    payload: dict[str, object] = {
        "employee_id": _employee_id(client, auth_headers),
        "tax_code": tax_code,
        "effective_from": "2026-05-01",
    }
    if tax_basis is not None:
        payload["tax_basis"] = tax_basis
    return payload


@pytest.mark.parametrize("tax_code", ["1257LM1", "1257LW1", "1257LX", "K100M1", "0TW1"])
def test_a_week1_month1_code_cannot_be_applied_cumulatively(
    client: TestClient,
    auth_headers: dict[str, str],
    tax_code: str,
) -> None:
    """The suffix is the instruction to ignore year-to-date figures.

    Accepting "cumulative" alongside it stored a record the pay run then taxed
    against the whole year's pay - the opposite of what the notice said.
    """
    response = client.post(
        "/api/v1/tax-code-history",
        json=_tax_code_change(client, auth_headers, tax_code, "cumulative"),
        headers=auth_headers,
    )
    assert response.status_code == 422, response.text
    assert "cumulative basis" in response.text


@pytest.mark.parametrize(
    ("tax_code", "tax_basis", "stored_basis"),
    [
        ("1257LM1", None, "non_cumulative"),
        ("1257LM1", "non_cumulative", "non_cumulative"),
        # A plain code with a separate week 1/month 1 indicator.
        ("1257L", "non_cumulative", "non_cumulative"),
        ("1257L", "cumulative", "cumulative"),
        ("BR", "cumulative", "cumulative"),
    ],
)
def test_a_basis_consistent_with_the_code_is_accepted(
    client: TestClient,
    auth_headers: dict[str, str],
    tax_code: str,
    tax_basis: str | None,
    stored_basis: str,
) -> None:
    response = client.post(
        "/api/v1/tax-code-history",
        json=_tax_code_change(client, auth_headers, tax_code, tax_basis),
        headers=auth_headers,
    )
    assert response.status_code == 201, response.text
    assert response.json()["tax_basis"] == stored_basis
