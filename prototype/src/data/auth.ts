// Persona sign-in for demos. Test personas only – see supabase/seed.sql.
import { supabase } from './client';
import type { CurrentCustomer, Persona } from './types';

const PERSONA_EMAIL: Record<Exclude<Persona, 'anonymous'>, string> = {
  trade: 'trade.builder@example.test',
  diy: 'diy.homeowner@example.test',
};

export async function signInAsPersona(persona: Persona): Promise<void> {
  const db = supabase();
  await db.auth.signOut();
  if (persona === 'anonymous') return;
  const password = import.meta.env.VITE_DEMO_PERSONA_PASSWORD;
  if (!password)
    throw new Error('VITE_DEMO_PERSONA_PASSWORD is not set (see prototype/.env.example).');
  const { error } = await db.auth.signInWithPassword({ email: PERSONA_EMAIL[persona], password });
  if (error) throw new Error(`Sign-in failed: ${error.message}`);
}

export async function getCurrentCustomer(): Promise<CurrentCustomer | null> {
  const db = supabase();
  const { data: session } = await db.auth.getSession();
  if (!session.session) return null;
  const { data, error } = await db
    .from('customers')
    .select(
      'customer_type, display_name, trade_accounts ( account_number, company_name, loyalty_tier )',
    )
    .maybeSingle();
  if (error || !data) return null;
  const account = Array.isArray(data.trade_accounts) ? data.trade_accounts[0] : data.trade_accounts;
  return {
    type: data.customer_type,
    displayName: data.display_name,
    tradeAccount: account
      ? {
          accountNumber: account.account_number,
          companyName: account.company_name,
          loyaltyTier: account.loyalty_tier,
        }
      : null,
  };
}
