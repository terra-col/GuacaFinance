-- 0032 · Probar el atajo de Wallet sin dejar basura.
-- Si el atajo se corre a mano llega sin tarjeta, comercio ni monto: con un token válido responde
-- {"status": "test"} y no escribe nada en wallet_inbox. Todo lo demás queda igual que en 0002.
create or replace function public.wallet_ingest(
  p_token text,
  p_card text,
  p_merchant text,
  p_amount bigint,
  p_occurred_on date default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.token_owner(p_token, 'wallet');
  v_card text := nullif(trim(p_card), '');
  v_merchant text := nullif(trim(p_merchant), '');
  v_day date := coalesce(p_occurred_on, (now() at time zone 'America/Bogota')::date);
  v_account uuid;
  v_category text;
begin
  if v_user is null then
    return null;
  end if;

  -- Correr el atajo a mano (sin pago) solo prueba la conexión: no deja nada por revisar.
  if v_card is null and v_merchant is null and coalesce(p_amount, 0) <= 0 then
    return jsonb_build_object('status', 'test');
  end if;

  select a.id into v_account from public.accounts a
  where a.user_id = v_user and lower(a.wallet_card_name) = lower(v_card);

  if v_account is null or p_amount is null or p_amount <= 0 then
    insert into public.wallet_inbox (user_id, card, merchant, amount, occurred_on)
    values (v_user, v_card, v_merchant, nullif(greatest(coalesce(p_amount, 0), 0), 0), v_day);
    return jsonb_build_object('status', 'review');
  end if;

  -- Atajos a veces dispara dos veces el mismo pago.
  if exists (
    select 1 from public.transactions t
    where t.user_id = v_user and t.account_id = v_account and t.source = 'wallet'
      and t.amount = p_amount and t.description is not distinct from v_merchant
      and t.created_at > now() - interval '2 minutes'
  ) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  -- Misma categoría que la última vez que se compró en ese comercio.
  select t.category into v_category from public.transactions t
  where t.user_id = v_user and t.category is not null and lower(t.description) = lower(v_merchant)
  order by t.occurred_on desc, t.created_at desc
  limit 1;

  insert into public.transactions (user_id, account_id, kind, amount, category, description, occurred_on, source)
  values (v_user, v_account, 'expense', p_amount, v_category, v_merchant, v_day, 'wallet');
  return jsonb_build_object('status', 'posted', 'category', v_category);
end;
$$;
revoke all on function public.wallet_ingest(text, text, text, bigint, date) from public;
grant execute on function public.wallet_ingest(text, text, text, bigint, date) to anon, authenticated;
