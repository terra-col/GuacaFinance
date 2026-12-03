// What a credit card has been charged since its cut: the purchases that will come in the next
// payment on top of a fixed one (a «rediferida» card pays a set value, and what is bought after
// the cut is added to it). Pure, so it is tested.
//
// A period runs from the day after one cut to the next cut, both included: what is bought on the
// cut day goes into that statement. A payment pays the period whose cut is the last one before it.
import { addDays, daysInMonth, dueDates, isAdjustment, shiftMonth, type Account, type Bill, type ChecklistItem, type Tx } from "./finance.ts";
import { installmentPayment, type CardPurchase } from "./installments.ts";

const pad = (n: number) => String(n).padStart(2, "0");

/** The cut date in a month ('YYYY-MM'): its statement day, or the month's last day when it is shorter. */
export function cutIn(month: string, day: number): string {
  return `${month}-${pad(Math.min(day, daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7)))))}`;
}

export interface CardPeriod {
  /** First and last day it covers, both included. */
  from: string;
  to: string;
  /** It follows the statement day; false: the calendar month, because the card has no statement day. */
  byCut: boolean;
}

/** The period that ends at the cut of that month. */
const periodEndingIn = (month: string, day: number): CardPeriod => ({
  from: addDays(cutIn(shiftMonth(month, -1), day), 1),
  to: cutIn(month, day),
  byCut: true,
});

/** The period running today: from the day after the last cut to the next one (today's cut included). */
export function currentPeriod(statementDay: number | null, today: string): CardPeriod {
  const month = today.slice(0, 7);
  if (!statementDay) return { from: `${month}-01`, to: cutIn(month, 31), byCut: false };
  return cutIn(month, statementDay) >= today ? periodEndingIn(month, statementDay) : periodEndingIn(shiftMonth(month, 1), statementDay);
}

/** The period a payment on `due` pays: the one whose cut is the last one before that date. */
export function periodPaidOn(statementDay: number, due: string): CardPeriod {
  const month = due.slice(0, 7);
  return cutIn(month, statementDay) < due ? periodEndingIn(month, statementDay) : periodEndingIn(shiftMonth(month, -1), statementDay);
}

/** The payment a period goes into: the first payment day after its cut. Null without a cut or a payment day. */
export const paymentOf = (period: CardPeriod, dueDay: number | null) => (period.byCut && dueDay ? dueDates(dueDay, addDays(period.to, 1), 1)[0] : null);

export interface CardSpending {
  /** What it adds to the statement: purchases less refunds, never below zero. */
  total: number;
  /** Purchases counted (refunds are not). */
  count: number;
  /** Of those, purchases in instalments: they count with their instalment, not their whole value. */
  inInstalments: number;
}

/**
 * Charged to the card between two dates, both included. A purchase registered in instalments
 * (same value and description as the movement) counts with its instalment, since that is what the
 * statement bills; refunds (an income on the card) take away. Balance adjustments do not count.
 */
export function cardSpending(account: Pick<Account, "id">, txs: Tx[], purchases: CardPurchase[], from: string, to: string): CardSpending {
  const inParts = purchases.filter((p) => p.account_id === account.id && p.installments > 1);
  const used = new Set<string>();
  let total = 0;
  let count = 0;
  let inInstalments = 0;
  for (const tx of txs) {
    if (tx.account_id !== account.id || isAdjustment(tx) || tx.occurred_on < from || tx.occurred_on > to) continue;
    if (tx.kind === "income") {
      total -= tx.amount;
      continue;
    }
    if (tx.kind !== "expense") continue;
    count++;
    const purchase = inParts.find((p) => !used.has(p.id) && p.amount === tx.amount && p.description.trim().toLowerCase() === (tx.description ?? "").trim().toLowerCase());
    if (purchase) {
      used.add(purchase.id);
      inInstalments++;
      total += purchase.monthly_payment ?? installmentPayment(purchase.amount, purchase.installments, purchase.annual_rate);
    } else total += tx.amount;
  }
  return { total: Math.max(0, total), count, inInstalments };
}

/**
 * The card's fixed payment, when it has one: its fixed bill in Pagos, else, on a «rediferida» card,
 * the instalment registered on it. A card that is not rediferida has a minimum there, not a fixed value.
 */
export function cardFixedPayment(account: Account, bills: Pick<Bill, "pays_account" | "amount" | "ended_month" | "every" | "once_month">[]): number | null {
  const bill = bills.find((b) => b.pays_account === account.id && !b.ended_month && !b.once_month && (b.every ?? "monthly") === "monthly");
  if (bill) return bill.amount;
  return account.refinanced && account.monthly_payment ? account.monthly_payment : null;
}

/** The estimate a card's fixed payment carries in Pagos. */
export interface CardEstimate {
  fixed: number;
  spent: number;
  count: number;
  /** The period it adds: from the day after the cut to the cut. */
  from: string;
  to: string;
  /** The cut has not come: more purchases can still be added. */
  open: boolean;
}

/**
 * A card's fixed payment in Pagos, with what was bought in the period it pays: «aprox.» that sum.
 * Only rows still to pay, with the usual value (a value set for the month already is the statement)
 * and a card with its statement day. Tapping it opens the form with the sum, since it is approximate.
 */
export function withCardEstimates(items: ChecklistItem[], accounts: Account[], txs: Tx[], purchases: CardPurchase[], today: string): ChecklistItem[] {
  return items.map((item) => {
    if (item.paid || item.skipped || item.planned || item.every || item.once || !item.due || !item.expected) return item;
    const card = accounts.find((a) => a.id === (item.type === "bill" ? item.paysDebt : item.type === "debt" ? item.id : undefined));
    if (!card || card.kind !== "credit_card" || !card.statement_day) return item;
    // A card's own row carries its minimum, unless it is rediferida: then it is its fixed value.
    if (item.type === "debt" && !card.refinanced) return item;
    const period = periodPaidOn(card.statement_day, item.due);
    if (period.from > today) return item;
    const spending = cardSpending(card, txs, purchases, period.from, period.to);
    if (spending.total <= 0) return item;
    const estimate: CardEstimate = { fixed: item.expected, spent: spending.total, count: spending.count, from: period.from, to: period.to, open: period.to >= today };
    return { ...item, expected: item.expected + spending.total, estimate };
  });
}

/** What a card's views show: the period running, and what its next payment would be. */
export interface CardNow {
  /** The period running today and what was charged in it so far. */
  period: CardPeriod;
  spent: CardSpending;
  /** The payment the running period goes into; null without a cut or a payment day. */
  paysOn: string | null;
  /** The card's fixed payment, if it has one. */
  fixed: number | null;
  /**
   * The next payment, when the card has a cut, a payment day and a fixed value: the fixed value
   * plus what was bought in the period it pays. Between a cut and its payment, that period is
   * already closed and is not the one running.
   */
  next: { due: string; period: CardPeriod; spent: number; total: number; closed: boolean } | null;
}

export function cardNow(account: Account, txs: Tx[], purchases: CardPurchase[], bills: Parameters<typeof cardFixedPayment>[1], today: string): CardNow {
  const period = currentPeriod(account.statement_day, today);
  const spent = cardSpending(account, txs, purchases, period.from, period.to);
  const fixed = cardFixedPayment(account, bills);
  let next: CardNow["next"] = null;
  if (account.statement_day && account.due_day && fixed) {
    const due = dueDates(account.due_day, today, 1)[0];
    const paid = periodPaidOn(account.statement_day, due);
    const charged = paid.from === period.from ? spent.total : cardSpending(account, txs, purchases, paid.from, paid.to).total;
    next = { due, period: paid, spent: charged, total: fixed + charged, closed: paid.to < today };
  }
  return { period, spent, paysOn: paymentOf(period, account.due_day), fixed, next };
}
