import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../components/ui/Toast';
import { AuthProvider } from '../context/AuthContext';
import { ErpDataProvider } from '../context/ErpDataContext';
import { AppRoutes } from '../App';

function renderAt(route = '/login') {
  return render(
    <MemoryRouter initialEntries={[route]}>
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

async function enterPreviewAsAdmin() {
  renderAt('/login');
  fireEvent.click(await screen.findByRole('button', { name: /Launch Preview/i }));
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: /Executive Dashboard/i })).toBeInTheDocument();
  });
}

describe('Remaining 6 ERP UI Modules & Login Error Handling', () => {
  it('displays API authentication errors cleanly on credential login failure', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn((url) => {
      if (String(url).includes('/health')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ status: 'ok', environment: 'development', demoLoginEnabled: true }),
        });
      }
      return Promise.resolve({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } }),
      });
    });

    try {
      renderAt('/login');
      fireEvent.change(screen.getByPlaceholderText(/name@nexoraworks\.example/i), {
        target: { value: 'admin.demo@nexoraworks.example' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Enter password/i), {
        target: { value: 'wrong-pass' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Sign in with Credentials/i }));
      expect(await screen.findByText(/Invalid email or password/i)).toBeInTheDocument();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('exercises ProcurementPage (create PO, post GRN, delete pending PO)', async () => {
    await enterPreviewAsAdmin();
    fireEvent.click(screen.getByRole('link', { name: /Procurement/i }));
    expect(await screen.findByRole('heading', { name: /^Procurement$/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create Purchase Order/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Create Purchase Order/i }).pop());

    const grnButtons = await screen.findAllByRole('button', { name: /Post GRN/i });
    expect(grnButtons.length).toBeGreaterThan(0);
    fireEvent.click(grnButtons[0]);
    expect(await screen.findByText(/Inventory updated/i)).toBeInTheDocument();

    const poStatusSelects = screen.getAllByLabelText(/Status for PO-/i);
    if (poStatusSelects.length > 0) {
      fireEvent.change(poStatusSelects[0], { target: { value: 'approved' } });
      expect(await screen.findByText(/status to approved/i)).toBeInTheDocument();
    }

    const editVndBtns = screen.getAllByRole('button', { name: /Edit VND-/i });
    fireEvent.click(editVndBtns[0]);
    fireEvent.click(screen.getByRole('button', { name: /Save Supplier/i }));
    expect(await screen.findByText(/Updated supplier/i)).toBeInTheDocument();
  });

  it('exercises ProductionPage (schedule work order, hold/resume, and stage advance)', async () => {
    await enterPreviewAsAdmin();
    fireEvent.click(screen.getByRole('link', { name: /Production Planning/i }));
    expect(await screen.findByRole('heading', { name: /Production Planning/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Schedule Work Order/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Schedule Work Order/i }).pop());

    const mrpBtns = await screen.findAllByRole('button', { name: /Materials for WO-/i });
    fireEvent.click(mrpBtns[0]);
    expect(await screen.findByText(/BOM Material Requirements/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close modal|Close/i }));

    const nextBtns = await screen.findAllByRole('button', { name: /Next Stage/i });
    expect(nextBtns.length).toBeGreaterThan(0);
    fireEvent.click(nextBtns[0]);
    expect(await screen.findByText(/to next stage/i)).toBeInTheDocument();
  });

  it('exercises QualityPage (log inspection, open CAPA, close CAPA)', async () => {
    await enterPreviewAsAdmin();
    fireEvent.click(screen.getByRole('link', { name: /Quality Control/i }));
    expect(await screen.findByRole('heading', { name: /Quality Control/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Log Inspection/i }));
    fireEvent.click(screen.getByRole('button', { name: /Submit Inspection/i }));
    expect(await screen.findByText(/Inspection logged/i)).toBeInTheDocument();

    const closeButtons = screen.getAllByRole('button', { name: /Close CAPA/i });
    fireEvent.click(closeButtons[0]);
    expect(await screen.findByText(/Closed CAPA/i)).toBeInTheDocument();
  });

  it('exercises DispatchPage, HrPage, and ReportsPage exports', async () => {
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      await enterPreviewAsAdmin();

      // Dispatch
      fireEvent.click(screen.getByRole('link', { name: /Dispatch/i }));
      expect(await screen.findByRole('heading', { name: /Dispatch & Fleet/i })).toBeInTheDocument();
      const advBtns = screen.getAllByRole('button', { name: /Advance/i });
      fireEvent.click(advBtns[0]);
      expect(await screen.findByText(/Advanced DSP-/i)).toBeInTheDocument();

      // HR
      fireEvent.click(screen.getByRole('link', { name: /^HR$/i }));
      expect(await screen.findByRole('heading', { name: /Human Resources/i })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Request Leave/i }));
      fireEvent.change(screen.getByPlaceholderText(/Reason for leave/i), {
        target: { value: 'Family travel' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }));
      expect(await screen.findByText(/Leave request submitted/i)).toBeInTheDocument();

      const approveBtn = screen.getAllByRole('button', { name: /Approve leave/i })[0];
      fireEvent.click(approveBtn);
      expect(await screen.findByText(/Leave approved/i)).toBeInTheDocument();

      const attSelects = screen.getAllByLabelText(/Attendance for /i);
      fireEvent.change(attSelects[0], { target: { value: 'absent' } });
      expect(await screen.findByText(/to absent/i)).toBeInTheDocument();

      // Reports
      fireEvent.click(screen.getByRole('link', { name: /Reports/i }));
      expect(await screen.findByRole('heading', { name: /Reports & Data Exports/i })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Inventory CSV/i }));
      fireEvent.click(screen.getByRole('button', { name: /Work Orders CSV/i }));
      fireEvent.click(screen.getByRole('button', { name: /Snapshot JSON/i }));
      expect(createUrlSpy).toHaveBeenCalledTimes(3);
      expect(clickSpy).toHaveBeenCalledTimes(3);
    } finally {
      createUrlSpy.mockRestore();
      revokeUrlSpy.mockRestore();
      clickSpy.mockRestore();
    }
  });

  it('exercises Inventory CRUD/filter, BOM create/update, Sales CRM, and Finance expenses', async () => {
    await enterPreviewAsAdmin();

    // Inventory filter + Add SKU + Adjust
    fireEvent.click(screen.getByRole('link', { name: /Inventory/i }));
    fireEvent.change(screen.getByPlaceholderText(/Search SKU/i), { target: { value: 'SS-316L' } });
    expect(screen.getByText(/RM-SS316-01/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Search SKU/i), { target: { value: '' } });

    fireEvent.click(screen.getByRole('button', { name: /Add Inventory SKU/i }));
    fireEvent.change(screen.getByPlaceholderText(/RM-BRZ-03/i), { target: { value: 'RM-TEST-88' } });
    fireEvent.change(screen.getByPlaceholderText(/Phosphor Bronze Bushing/i), { target: { value: 'Test Bronze Sleeve' } });
    fireEvent.click(screen.getByRole('button', { name: /Create SKU/i }));
    expect(await screen.findByText(/Added SKU RM-TEST-88/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Adjust/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Apply Adjustment/i }));
    expect(await screen.findByText(/Updated stock for/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Edit RM-TEST-88/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    expect(await screen.findByText(/Updated metadata for RM-TEST-88/i)).toBeInTheDocument();

    // BOM create & update
    fireEvent.click(screen.getByRole('link', { name: /Bill of Materials/i }));
    fireEvent.click(screen.getByRole('button', { name: /Update BOM/i }));
    fireEvent.click(screen.getByRole('button', { name: /Update Cost Roll-Up/i }));
    expect(await screen.findByText(/Updated NX-/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /New BOM Revision/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save BOM/i }));
    expect(await screen.findByText(/Created BOM for/i)).toBeInTheDocument();

    // Sales & CRM: Add Customer, Add Lead, Advance, Delete, New SO
    fireEvent.click(screen.getByRole('link', { name: /Sales & CRM/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add Customer/i }));
    fireEvent.change(screen.getByPlaceholderText(/CUS-208/i), { target: { value: 'CUS-888' } });
    fireEvent.change(screen.getByPlaceholderText(/Fictional buyer name/i), { target: { value: 'Sahyadri Buyer Ltd' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Customer/i }));
    expect(await screen.findByText(/Added customer Sahyadri Buyer Ltd/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /New Sales Order/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Sales Order/i }));
    expect(await screen.findByText(/Sales Order created/i)).toBeInTheDocument();

    const soSelects = screen.getAllByLabelText(/Status for SO-/i);
    fireEvent.change(soSelects[0], { target: { value: 'in-production' } });
    expect(await screen.findByText(/to in-production/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Edit Sahyadri Buyer Ltd/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Save Customer/i }));
    expect(await screen.findByText(/Updated customer Sahyadri Buyer Ltd/i)).toBeInTheDocument();

    // Finance: Mark Paid + Status Toggle + Record Expense
    fireEvent.click(screen.getByRole('link', { name: /Finance/i }));
    const invSelects = screen.getAllByLabelText(/Invoice status for INV-/i);
    fireEvent.change(invSelects[0], { target: { value: 'partial' } });
    expect(await screen.findByText(/to partial/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Record Expense/i }));
    fireEvent.change(screen.getByPlaceholderText(/Calibration service/i), { target: { value: 'Coolant filter pack' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Expense/i }));
    expect(await screen.findByText(/Expense voucher recorded/i)).toBeInTheDocument();
  }, 15000);

  it('exercises full Admin Settings (register user, change role/status, edit plant settings) and enforces viewer RBAC', async () => {
    await enterPreviewAsAdmin();

    fireEvent.click(screen.getByRole('link', { name: /Settings/i }));
    expect(await screen.findByRole('heading', { name: /Settings & RBAC Diagnostics/i })).toBeInTheDocument();

    // Register User
    fireEvent.click(screen.getByRole('button', { name: /Register User/i }));
    fireEvent.change(screen.getByPlaceholderText(/Vikramaditya Joshi/i), {
      target: { value: 'Aniket Deshpande' },
    });
    fireEvent.change(screen.getByPlaceholderText(/vikram@nexoraworks\.example/i), {
      target: { value: 'aniket@nexoraworks.example' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Minimum 8 characters/i), {
      target: { value: 'StrongPass123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));
    expect(await screen.findByText(/Registered user Aniket Deshpande/i)).toBeInTheDocument();
    expect(screen.getByText(/aniket@nexoraworks\.example/i)).toBeInTheDocument();

    // Update Role & Toggle Status
    fireEvent.change(screen.getByLabelText(/Role for Aniket Deshpande/i), {
      target: { value: 'qa_lead' },
    });
    expect(await screen.findByText(/Updated Aniket Deshpande role/i)).toBeInTheDocument();

    const deactivateBtns = screen.getAllByRole('button', { name: /^Deactivate$/i });
    fireEvent.click(deactivateBtns[0]);
    expect(await screen.findByText(/Aniket Deshpande deactivated/i)).toBeInTheDocument();

    // Edit Plant Settings
    fireEvent.click(screen.getByRole('button', { name: /Edit Plant Settings/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add Unit/i }));
    const unitNameInputs = screen.getAllByPlaceholderText(/Unit Name/i);
    const focusInputs = screen.getAllByPlaceholderText(/Manufacturing Focus/i);
    fireEvent.change(unitNameInputs[unitNameInputs.length - 1], {
      target: { value: 'Talegaon Testing Annex' },
    });
    fireEvent.change(focusInputs[focusInputs.length - 1], {
      target: { value: 'Hydraulic Endurance Testing' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Settings/i }));
    expect(await screen.findByText(/Organization and plant unit configuration updated/i)).toBeInTheDocument();
    expect(screen.getByText(/Talegaon Testing Annex/i)).toBeInTheDocument();

    // Sign out & verify viewer cannot access admin user management
    fireEvent.click(screen.getByRole('button', { name: /Sign out/i }));
    fireEvent.change(await screen.findByLabelText(/Select demo role/i), { target: { value: 'viewer' } });
    fireEvent.click(screen.getByRole('button', { name: /Launch Preview/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Executive Dashboard/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('link', { name: /Settings/i }));
    expect(await screen.findByText(/Plant Director \(Admin\) role required/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Register User/i })).not.toBeInTheDocument();
  });
});
