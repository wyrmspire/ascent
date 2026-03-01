'use client';

import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function RootPage() {
  const { hasCompletedOnboarding } = useAppStore();
  const router = useRouter();

  useEffect(() => {
    if (hasCompletedOnboarding) {
      router.push('/home');
    } else {
      router.push('/onboarding');
    }
  }, [hasCompletedOnboarding, router]);

  return (
    <div className="flex items-center justify-center h-screen bg-slate-50">
      <div className="w-8 h-8 rounded-full border-2 border-slate-900 border-t-transparent animate-spin" />
    </div>
  );
}
