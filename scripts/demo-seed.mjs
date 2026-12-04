const baseUrl = "http://localhost:3000/api/contracts";
const demo = [
  {
    status: "draft",
    contract: {
      productName: "Thanh long ruột đỏ", quantity: 2_000, unit: "kg", pricePerUnit: 28_000,
      deliveryDate: "2027-01-15", farmerName: "Trần Thị Bích",
      enterpriseName: "HTX Thực phẩm Sạch Lâm Đồng", paymentTerms: "30_70",
    },
  },
  {
    status: "pending",
    contract: {
      productName: "Gạo thơm ST25 vụ đông xuân", quantity: 1_200, unit: "kg", pricePerUnit: 32_000,
      deliveryDate: "2027-01-12", farmerName: "Võ Minh Tuấn",
      enterpriseName: "Hợp tác xã Lúa gạo Đồng bằng Sông Cửu Long", paymentTerms: "100_delivery",
    },
  },
  {
    status: "signed",
    contract: {
      productName: "Cà phê Robusta nhân xanh", quantity: 500, unit: "kg", pricePerUnit: 60_000,
      deliveryDate: "2026-12-30", farmerName: "Nguyễn Văn A",
      enterpriseName: "Công ty TNHH Nông sản Tây Nguyên", paymentTerms: "50_50",
    },
  },
  {
    status: "signed",
    dispute: "Độ ẩm của lô hồ tiêu cao hơn mức thỏa thuận khi nhận hàng.",
    contract: {
      productName: "Hồ tiêu đen Chư Sê", quantity: 240, unit: "kg", pricePerUnit: 145_000,
      deliveryDate: "2027-01-08", farmerName: "Lê Thị Hương",
      enterpriseName: "Công ty Chế biến Gia vị Cao nguyên", paymentTerms: "30_70",
    },
  },
];

async function request(path = "", method = "GET", data) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(`${method} ${path || "/"} → ${response.status}${detail.error ? `: ${detail.error}` : ""}`);
  }
  return response.json();
}

function matches(contract, input) {
  return Object.entries(input).every(([key, value]) => contract[key] === value);
}

async function seed() {
  const existing = await request();
  if (existing.length > 0) {
    console.warn(`Database already contains ${existing.length} contract(s).`);
    if (existing.some((contract) => !demo.some((entry) => matches(contract, entry.contract)))) {
      console.warn("Demo seed skipped. Use an empty demo database to preserve the existing contracts.");
      return;
    }
  }

  for (const entry of demo) {
    const matchesForEntry = existing.filter((contract) => matches(contract, entry.contract));
    if (matchesForEntry.length > 1) throw new Error(`More than one demo match for ${entry.contract.productName}`);
    const found = matchesForEntry[0];
    let contract = found ?? await request("", "POST", entry.contract);
    if (!found) console.log(`Created #${contract.id}: ${contract.productName}`);

    if (contract.status === "draft" && entry.status !== "draft") {
      contract = await request(`/${contract.id}/status`, "PATCH", { status: "pending" });
    }
    if (contract.status === "pending" && entry.status === "signed") {
      contract = await request(`/${contract.id}/status`, "PATCH", { status: "signed" });
    }
    if (contract.status === "signed" && entry.status === "signed") {
      const amount = contract.totalValue - contract.depositedAmount;
      if (amount > 0) contract = await request(`/${contract.id}/deposit`, "POST", { amount });
      const first = contract.milestones.find((milestone) => milestone.step === 1);
      if (entry.dispute && first && !first.disputed && !first.released) {
        contract = await request(`/${contract.id}/milestones/${first.id}/dispute`, "POST", {
          party: "enterprise", reason: entry.dispute,
        });
      }
    }

    const disputed = contract.milestones.some((milestone) => milestone.disputed);
    console.log(`#${contract.id} ${contract.productName}: ${contract.status}, deposit ${contract.depositedAmount} VND${disputed ? ", disputed milestone" : ""}`);
  }
}

seed().catch((error) => {
  console.error(`Demo seed failed: ${error.message}. Check the local API; rerunning can resume a partial demo seed.`);
  process.exitCode = 1;
});
