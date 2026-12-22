import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { TransactionModal } from '../transactions/TransactionModal';

export function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const handleTransactionSaved = () => {
    setRefreshTick((t) => t + 1);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120]">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <Topbar
          onOpenMenu={() => setMobileMenuOpen(true)}
          onQuickAdd={() => setQuickAddOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet context={{ refreshTick, triggerRefresh: handleTransactionSaved }} />
        </main>
      </div>

      <TransactionModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        defaultType="expense"
        onSaved={handleTransactionSaved}
      />
    </div>
  );
}
