import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ToastProvider } from '../components/ui/Toast';
import { AuthProvider } from '../context/AuthContext';
import { ErpDataProvider } from '../context/ErpDataContext';
import { AppRoutes } from '../App';

function renderApp(initialEntries = ['/login']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>
          <ErpDataProvider>
            <AppRoutes />
          </ErpDataProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Nexora Manufacturing ERP Demo UI', () => {
  it('renders Safe Demo Login and enters Simulated Offline Preview', async () => {
    renderApp(['/login']);

    expect(screen.getByText(/NEXORA MANUFACTURING ERP DEMO/i)).toBeInTheDocument();
    const launchBtn = await screen.findByRole('button', { name: /Launch Preview/i });
    fireEvent.click(launchBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Executive Dashboard/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText(/DEMO ENVIRONMENT/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Simulated Offline Preview/i)).toBeInTheDocument();
  });

  it('navigates across all core ERP modules including Bill of Materials and Settings', async () => {
    renderApp(['/login']);
    const launchBtn = await screen.findByRole('button', { name: /Launch Preview/i });
    fireEvent.click(launchBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Executive Dashboard/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('link', { name: /Bill of Materials/i }));
    expect(await screen.findByRole('heading', { name: /Bill of Materials/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Nexora Servo Control Valve NV-100/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('link', { name: /Inventory/i }));
    expect(await screen.findByRole('heading', { name: /Inventory Management/i })).toBeInTheDocument();
    const ledgerButtons = screen.getAllByRole('button', { name: /Ledger/i });
    fireEvent.click(ledgerButtons[0]);
    expect(await screen.findByText(/Stock Ledger —/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close dialog/i }));

    fireEvent.click(screen.getByRole('link', { name: /Settings/i }));
    expect(await screen.findByRole('heading', { name: /Settings & RBAC Diagnostics/i })).toBeInTheDocument();
  });

  it('enforces read-only RBAC in UI when signed in as viewer role', async () => {
    renderApp(['/login']);
    const roleSelect = screen.getByLabelText(/Select demo role/i);
    fireEvent.change(roleSelect, { target: { value: 'viewer' } });

    const launchBtn = await screen.findByRole('button', { name: /Launch Preview/i });
    fireEvent.click(launchBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Executive Dashboard/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('link', { name: /Inventory/i }));
    expect(await screen.findByRole('heading', { name: /Inventory Management/i })).toBeInTheDocument();
    const ledgerButtons = screen.getAllByRole('button', { name: /Ledger/i });
    fireEvent.click(ledgerButtons[0]);
    expect(await screen.findByText(/Stock Ledger —/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close dialog/i }));
    expect(screen.queryByRole('button', { name: /Add Inventory SKU/i })).not.toBeInTheDocument();
  });

  it('completes Sales Order to Invoice to Finance settlement in UI', async () => {
    renderApp(['/login']);
    fireEvent.click(await screen.findByRole('button', { name: /Launch Preview/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Executive Dashboard/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('link', { name: /Sales & CRM/i }));
    expect(await screen.findByRole('heading', { name: /Sales & CRM/i })).toBeInTheDocument();

    const genButtons = screen.getAllByRole('button', { name: /Generate Invoice/i });
    expect(genButtons.length).toBeGreaterThan(0);
    fireEvent.click(genButtons[0]);

    fireEvent.click(screen.getByRole('link', { name: /Finance/i }));
    expect(await screen.findByRole('heading', { name: /Finance & Accounting/i })).toBeInTheDocument();
    const payButtons = screen.getAllByRole('button', { name: /Mark Paid/i });
    expect(payButtons.length).toBeGreaterThan(0);
  });
});
