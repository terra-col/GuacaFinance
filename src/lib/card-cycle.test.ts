import { test } from "node:test";
import assert from "node:assert/strict";
import { cardFixedPayment, cardNow, cardSpending, currentPeriod, cutIn, paymentOf, periodPaidOn, withCardEstimates } from "./card-cycle.ts";
import type { Account, ChecklistItem, Tx } from "./finance.ts";
import type { CardPurchase } from "./installments.ts";

const card: Account = {
  id: "visa",
  kind: "credit_card",
  name: "Visa de ejemplo",
  institution: null,
  opening_balance: 3_000_000,
  opening_date: "2026-01-01",
  credit_limit: 5_000_000,
  annual_rate: 28,
  monthly_payment: 400_000,
  statement_day: 15,
  due_day: 30,
  wallet_card_name: null,
  refinanced: true,
};

let n = 0;
const tx = (occurred_on: string, amount: number, extra: Partial<Tx> = {}): Tx => ({
  id: `t${++n}`,
  account_id: "visa",
  source_account_id: null,
  kind: "expense",
  amount,
  category: "Mercado",
  description: "Compra",
  occurred_on,
  source: "manual",
  bill_id: null,
  ...extra,
});

test("card cycle: the cut falls on its day, or on the last day of a short month", () => {
  assert.equal(cutIn("2026-11", 15), "2026-11-15");
  assert.equal(cutIn("2026-02", 31), "2026-02-28");
});

test("card cycle: the period running today goes from the day after the cut to the next cut", () => {
  assert.deepEqual(currentPeriod(15, "2026-12-02"), { from: "2026-11-16", to: "2026-12-15", byCut: true });
  assert.deepEqual(currentPeriod(15, "2026-12-15"), { from: "2026-11-16", to: "2026-12-15", byCut: true }, "the cut day goes into that statement");
  assert.deepEqual(currentPeriod(15, "2026-12-16"), { from: "2026-12-16", to: "2027-01-15", byCut: true });
  assert.deepEqual(currentPeriod(31, "2026-03-05"), { from: "2026-03-01", to: "2026-03-31", byCut: true }, "after a February cut on the 28th");
  assert.deepEqual(currentPeriod(null, "2026-12-02"), { from: "2026-12-01", to: "2026-12-31", byCut: false }, "without a statement day, the month");
});

test("card cycle: a payment pays the period whose cut is the last one before it", () => {
  assert.deepEqual(periodPaidOn(15, "2026-12-30"), { from: "2026-11-16", to: "2026-12-15", byCut: true }, "cut and payment in the same month");
  assert.deepEqual(periodPaidOn(25, "2026-12-10"), { from: "2026-10-26", to: "2026-11-25", byCut: true }, "payment in the month after the cut");
  assert.deepEqual(periodPaidOn(10, "2026-12-10"), { from: "2026-10-11", to: "2026-11-10", byCut: true }, "a cut on the payment day is the next one");
  assert.equal(paymentOf(currentPeriod(15, "2026-12-02"), 30), "2026-12-30");
  assert.equal(paymentOf(currentPeriod(25, "2026-12-02"), 10), "2027-01-10");
  assert.equal(paymentOf(currentPeriod(null, "2026-12-02"), 10), null, "no cut, no payment to point at");
});

test("card cycle: spending counts purchases less refunds, not adjustments, payments or other cards", () => {
  const txs = [
    tx("2026-11-15", 900_000), // previous statement
    tx("2026-11-16", 120_000),
    tx("2026-12-01", 80_000),
    tx("2026-12-02", 30_000, { kind: "income", description: "Devolución" }),
    tx("2026-12-01", 500_000, { kind: "payment", category: null }),
    tx("2026-12-01", 50_000, { category: "Ajuste de saldo" }),
    tx("2026-12-01", 70_000, { account_id: "otra" }),
  ];
  assert.deepEqual(cardSpending(card, txs, [], "2026-11-16", "2026-12-15"), { total: 170_000, count: 2, inInstalments: 0 });
  assert.equal(cardSpending(card, [tx("2026-12-01", 10_000, { kind: "income" })], [], "2026-11-16", "2026-12-15").total, 0, "never below zero");
});

test("card cycle: a purchase in instalments counts with its instalment", () => {
  const tv: CardPurchase = {
    id: "p1",
    account_id: "visa",
    description: "Televisor",
    amount: 2_400_000,
    installments: 12,
    first_due_month: "2026-12",
    monthly_payment: 230_000,
    annual_rate: null,
    rate_type: null,
    refinanced: false,
  };
  const txs = [tx("2026-11-20", 2_400_000, { description: "televisor " }), tx("2026-11-21", 50_000)];
  assert.deepEqual(cardSpending(card, txs, [tv], "2026-11-16", "2026-12-15"), { total: 280_000, count: 2, inInstalments: 1 });
  const noFee = { ...tv, monthly_payment: null };
  assert.equal(cardSpending(card, txs, [noFee], "2026-11-16", "2026-12-15").total, 250_000, "without the bank's instalment, it is computed");
});

test("card cycle: the fixed payment is its fixed bill, else the instalment of a rediferida card", () => {
  const bill = { pays_account: "visa", amount: 600_000, ended_month: null, every: "monthly" as const, once_month: null };
  assert.equal(cardFixedPayment(card, [bill]), 600_000);
  assert.equal(cardFixedPayment(card, []), 400_000);
  assert.equal(cardFixedPayment({ ...card, refinanced: false }, []), null, "a minimum is not a fixed value");
  assert.equal(cardFixedPayment(card, [{ ...bill, ended_month: "2026-10" }]), 400_000, "an ended bill does not count");
});

const row = (extra: Partial<ChecklistItem> = {}): ChecklistItem => ({
  type: "bill",
  id: "b1",
  name: "Cuota Visa",
  paysDebt: "visa",
  due: "2026-12-30",
  expected: 600_000,
  paid: false,
  paidAmount: 0,
  overdue: false,
  skipped: null,
  quick: { amount: 600_000, accountId: "ahorros" },
  ...extra,
});

test("card cycle: the fixed payment in Pagos carries what was bought since the cut", () => {
  const txs = [tx("2026-11-20", 200_000), tx("2026-12-01", 100_000)];
  const [item] = withCardEstimates([row()], [card], txs, [], "2026-12-02");
  assert.equal(item.expected, 900_000);
  assert.deepEqual(item.estimate, { fixed: 600_000, spent: 300_000, count: 2, from: "2026-11-16", to: "2026-12-15", open: true });
  assert.deepEqual(item.quick, { amount: 600_000, accountId: "ahorros" }, "the account stays; the row opens the form instead");

  const [closed] = withCardEstimates([row()], [card], txs, [], "2026-12-20");
  assert.equal(closed.estimate?.open, false, "after the cut, the sum is final");
});

test("card cycle: no estimate when the row is paid, has its month's value, or the card lacks what it needs", () => {
  const txs = [tx("2026-11-20", 200_000)];
  const same = (item: ChecklistItem, accounts = [card], at = "2026-12-02") => assert.equal(withCardEstimates([item], accounts, txs, [], at)[0], item);
  same(row({ paid: true }));
  same(row({ planned: { item_type: "bill", item_id: "b1", month: "2026-12", amount: 1_000_000 } as ChecklistItem["planned"] }));
  same(row(), [{ ...card, statement_day: null }]);
  same(row({ paysDebt: undefined }));
  same(row({ type: "debt", id: "visa", paysDebt: undefined }), [{ ...card, refinanced: false }]);
  same(row({ due: "2027-01-30" }), [card], "2026-11-10");
  assert.equal(withCardEstimates([row()], [card], [], [], "2026-12-02")[0].estimate, undefined, "nothing bought, nothing to add");
  assert.equal(withCardEstimates([row({ type: "debt", id: "visa", paysDebt: undefined, expected: 400_000 })], [card], txs, [], "2026-12-02")[0].expected, 600_000, "a rediferida card's own row");
});

test("card cycle: the card's view, before and after the cut", () => {
  const txs = [tx("2026-11-20", 200_000), tx("2026-12-10", 100_000), tx("2026-12-18", 50_000)];
  const before = cardNow(card, txs, [], [], "2026-12-12");
  assert.deepEqual(before.period, { from: "2026-11-16", to: "2026-12-15", byCut: true });
  assert.equal(before.spent.total, 300_000);
  assert.equal(before.paysOn, "2026-12-30");
  assert.deepEqual(before.next, { due: "2026-12-30", period: before.period, spent: 300_000, total: 700_000, closed: false });

  // Between the cut and the payment: the closed period goes to the 30th, the new one to January.
  const after = cardNow(card, txs, [], [], "2026-12-20");
  assert.equal(after.spent.total, 50_000);
  assert.equal(after.paysOn, "2027-01-30");
  assert.equal(after.next?.total, 700_000);
  assert.equal(after.next?.closed, true);

  const plain = cardNow({ ...card, refinanced: false, statement_day: null }, txs, [], [], "2026-12-20");
  assert.deepEqual(plain.period, { from: "2026-12-01", to: "2026-12-31", byCut: false });
  assert.equal(plain.spent.total, 150_000, "without a cut, the month so far");
  assert.equal(plain.paysOn, null);
  assert.equal(plain.next, null);
});
