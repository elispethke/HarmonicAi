import { create } from 'zustand';
import { Plan } from '@/features/subscription/types';

interface SubscriptionStore {
  plan: Plan;
  // 🔌 Stripe integration: replace setPlan with real purchase flow
  //   const { data } = await stripe.initPaymentSheet({ ... })
  //   After successful purchase: setPlan(selectedPlan)
  setPlan: (plan: Plan) => void;
}

export const useSubscriptionStore = create<SubscriptionStore>((set) => ({
  // ⚠️ DEV MODE: set to 'premium' so all features are accessible for testing.
  // Change to 'free' before production or when Stripe is wired up.
  plan: 'premium',

  setPlan: (plan) => set({ plan }),
}));
