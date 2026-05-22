const API_BASE_URL = "http://localhost:5000/api";
const CONTRACT_ADDRESS = "0xa11d150c6Dbf7920f2C5911D14d9bD9CE11BC7Bd";
const CONTRACT_ABI = [
  {
    inputs: [{ internalType: "string", name: "data", type: "string" }],
    name: "storeEvidence",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ internalType: "uint256", name: "id", type: "uint256" }],
    name: "getEvidence",
    outputs: [
      { internalType: "uint256", name: "", type: "uint256" },
      { internalType: "string", name: "", type: "string" },
      { internalType: "address", name: "", type: "address" },
      { internalType: "uint256", name: "", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "evidenceCount",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  }
];

const ROLES = ["Citizen", "Police", "Lawyer", "Judge", "Admin"];
const page = document.body.dataset.page;

document.addEventListener("DOMContentLoaded", () => {
  restoreWalletLabels();

  if (page === "home") initializeHomePage();
  if (page === "register") initializeRegisterPage();
  if (page === "login") initializeLoginPage();
  if (page === "dashboard") initializeDashboardPage();
});

function initializeHomePage() {
  const connectWalletBtn = document.getElementById("connectWalletBtn");
  const disconnectWalletBtn = document.getElementById("disconnectWalletBtn");
  connectWalletBtn?.addEventListener("click", async () => {
    const result = await connectWallet();
    setMessage("statusMessage", result.message, result.success);
  });
  disconnectWalletBtn?.addEventListener("click", async () => {
    await disconnectWallet();
    setMessage("statusMessage", "Wallet disconnected from the app.", true);
  });
}

function initializeRegisterPage() {
  const walletButton = document.getElementById("registerWalletBtn");
  const registerForm = document.getElementById("registerForm");

  walletButton?.addEventListener("click", async () => {
    const result = await connectWallet();
    updateWalletElement("registerWalletDisplay");
    setMessage("registerMessage", result.message, result.success);
  });

  registerForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
      name: document.getElementById("registerName").value.trim(),
      email: document.getElementById("registerEmail").value.trim(),
      password: document.getElementById("registerPassword").value.trim(),
      role: document.getElementById("registerRole").value
    };

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Registration failed.");

      const walletAddress = getStoredWalletAddress();
      if (walletAddress) await syncUserWalletToBackend(data.user.id, walletAddress);

      setMessage("registerMessage", `${data.message} Redirecting to login...`, true);
      registerForm.reset();

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1200);
    } catch (error) {
      setMessage("registerMessage", error.message, false);
    }
  });
}

function initializeLoginPage() {
  const loginForm = document.getElementById("loginForm");

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
      email: document.getElementById("loginEmail").value.trim(),
      password: document.getElementById("loginPassword").value.trim()
    };

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Login failed.");

      const sessionUser = {
        ...data.user,
        walletAddress: data.user.walletAddress || getStoredWalletAddress() || ""
      };

      localStorage.setItem("justicechainUser", JSON.stringify(sessionUser));
      sessionStorage.setItem("justicechainLoggedIn", "true");
      setMessage("loginMessage", `${data.message} Opening dashboard...`, true);

      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 900);
    } catch (error) {
      setMessage("loginMessage", error.message, false);
    }
  });
}

async function initializeDashboardPage() {
  const activeUser = getStoredUser();

  if (!activeUser) {
    window.location.href = "login.html";
    return;
  }

  document.getElementById("dashboardUserName").textContent = activeUser.name;
  document.getElementById("dashboardUserRole").textContent = activeUser.role;
  updateWalletElement("dashboardWalletAddress");
  renderRolePanel(activeUser.role);

  document.getElementById("dashboardWalletBtn")?.addEventListener("click", async () => {
    const result = await connectWallet();
    const walletAddress = getStoredWalletAddress();
    updateWalletElement("dashboardWalletAddress");

    if (walletAddress) {
      await syncUserWalletToBackend(activeUser.id, walletAddress);
      updateStoredUser({ walletAddress });
    }

    setNotice(result.message, result.success);
  });
  document.getElementById("dashboardDisconnectWalletBtn")?.addEventListener("click", async () => {
    await disconnectWallet();
    updateStoredUser({ walletAddress: "" });
    setNotice("Wallet disconnected from the app.", true);
  });

  document.getElementById("logoutBtn")?.addEventListener("click", logout);
  document.getElementById("refreshDataBtn")?.addEventListener("click", refreshDashboardData);

  await refreshDashboardData();
}

async function refreshDashboardData() {
  const user = getStoredUser();

  try {
    const [evidenceRecords, caseRecords, firRecords, userRecords] = await Promise.all([
      fetchJson(`${API_BASE_URL}/evidence`),
      fetchJson(`${API_BASE_URL}/cases`),
      fetchJson(`${API_BASE_URL}/firs`),
      fetchJson(`${API_BASE_URL}/users`)
    ]);

    renderEvidenceFeed(evidenceRecords, user.role);
    renderCaseFeed(caseRecords);
    renderRolePanel(user.role, { evidenceRecords, caseRecords, firRecords, userRecords });
    setNotice(`Data refreshed for ${user.role}.`, true);
  } catch (error) {
    setNotice(error.message, false);
  }
}

function renderRolePanel(role, data = { evidenceRecords: [], caseRecords: [], firRecords: [], userRecords: [] }) {
  const title = document.getElementById("rolePanelTitle");
  const content = document.getElementById("rolePanelContent");

  title.textContent = `${role} Panel`;
  content.innerHTML = "";

  const templateMap = {
    Citizen: "citizenTemplate",
    Police: "policeTemplate",
    Lawyer: "lawyerTemplate",
    Judge: "judgeTemplate",
    Admin: "adminTemplate"
  };

  const template = document.getElementById(templateMap[role]);
  if (!template) {
    content.innerHTML = '<p class="empty-state">Unsupported role.</p>';
    return;
  }

  content.appendChild(template.content.cloneNode(true));

  if (role === "Citizen") bindCitizenPanel();
  if (role === "Police") renderPolicePanel(data.evidenceRecords, data.firRecords);
  if (role === "Lawyer") renderLawyerPanel(data.evidenceRecords, data.firRecords);
  if (role === "Judge") renderJudgePanel(data.caseRecords, data.evidenceRecords, data.firRecords);
  if (role === "Admin") renderAdminPanel(data.userRecords);
}

function bindCitizenPanel() {
  const evidenceForm = document.getElementById("evidenceForm");

  evidenceForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const user = getStoredUser();
    const walletAddress = getStoredWalletAddress();
    const title = document.getElementById("evidenceTitle").value.trim();
    const complaint = document.getElementById("evidenceComplaint").value.trim();
    const description = document.getElementById("evidenceDescription").value.trim();
    const type = document.getElementById("evidenceType").value.trim();
    const evidenceFile = document.getElementById("evidenceFile").files[0];

    try {
      let blockchainResult = { transactionHash: "", recordId: null };

      if (walletAddress && evidenceFile && description) {
        setMessage("evidenceMessage", "Submitting evidence to blockchain...", true);
        blockchainResult = await storeEvidenceOnBlockchain(description);
      }

      const formData = new FormData();
      formData.append("title", title);
      formData.append("complaint", complaint);
      formData.append("description", description);
      formData.append("type", type);
      formData.append("fileCategory", type);
      formData.append("walletAddress", walletAddress);
      formData.append("blockchainTxHash", blockchainResult.transactionHash);
      formData.append("blockchainRecordId", blockchainResult.recordId);
      formData.append("uploadedBy", user.name);
      formData.append("uploadSource", "Citizen");
      if (evidenceFile) {
        formData.append("evidenceFile", evidenceFile);
      }

      await fetch(`${API_BASE_URL}/evidence`, {
        method: "POST",
        body: formData
      }).then(handleJsonResponse);

      evidenceForm.reset();
      setMessage(
        "evidenceMessage",
        blockchainResult.transactionHash
          ? `Complaint and evidence submitted successfully. Tx: ${blockchainResult.transactionHash}`
          : "Complaint submitted successfully.",
        true
      );
      await refreshDashboardData();
    } catch (error) {
      setMessage("evidenceMessage", error.message, false);
    }
  });
}

function renderPolicePanel(evidenceRecords = [], firRecords = []) {
  const evidencePanel = document.getElementById("policeEvidencePanel");
  const firPanel = document.getElementById("policeFirPanel");
  const policeEvidenceForm = document.getElementById("policeEvidenceForm");
  if (!evidencePanel || !firPanel || !policeEvidenceForm) return;

  policeEvidenceForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const file = document.getElementById("policeEvidenceFile").files[0];
    const formData = new FormData();
    formData.append("title", document.getElementById("policeEvidenceTitle").value.trim());
    formData.append("description", document.getElementById("policeEvidenceDescription").value.trim());
    formData.append("type", document.getElementById("policeEvidenceType").value.trim());
    formData.append("fileCategory", document.getElementById("policeEvidenceType").value.trim());
    formData.append("uploadedBy", getStoredUser().name);
    formData.append("uploadSource", "Police");
    formData.append("verified", "true");
    if (file) {
      formData.append("evidenceFile", file);
    }

    try {
      await fetch(`${API_BASE_URL}/evidence`, {
        method: "POST",
        body: formData
      }).then(handleJsonResponse);

      policeEvidenceForm.reset();
      setMessage("policeEvidenceMessage", "Verified police evidence uploaded successfully.", true);
      await refreshDashboardData();
    } catch (error) {
      setMessage("policeEvidenceMessage", error.message, false);
    }
  });

  const pendingItems = evidenceRecords.filter((item) => !item.verified);
  if (pendingItems.length === 0) {
    evidencePanel.innerHTML = '<p class="empty-state">No pending evidence to verify.</p>';
  } else {
    evidencePanel.innerHTML = pendingItems
      .map(
        (item) => `
          <div class="list-card">
            <h4>${item.title}</h4>
            <p>Source: ${item.uploadSource || "Citizen"}</p>
            <p>Complaint: ${item.complaint || "No complaint provided"}</p>
            <p>${item.description}</p>
            <span class="pill pending">${item.status}</span>
            <button class="secondary-btn full-width verify-btn" data-id="${item.id}">Mark as Verified</button>
          </div>
        `
      )
      .join("");

    evidencePanel.querySelectorAll(".verify-btn").forEach((button) => {
      button.addEventListener("click", async () => {
        try {
          await fetch(`${API_BASE_URL}/evidence/${button.dataset.id}/verify`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ verifierName: getStoredUser().name })
          }).then(handleJsonResponse);

          setNotice("Evidence marked as verified.", true);
          await refreshDashboardData();
        } catch (error) {
          setNotice(error.message, false);
        }
      });
    });
  }

  const verifiedWithoutFir = evidenceRecords.filter((item) => item.verified && !item.firFiled);
  if (verifiedWithoutFir.length === 0) {
    firPanel.innerHTML = '<p class="empty-state">No verified evidence is waiting for FIR filing.</p>';
  } else {
    firPanel.innerHTML = verifiedWithoutFir
      .map(
        (item) => `
            <form class="list-card fir-form" data-id="${item.id}">
              <h4>File FIR For: ${item.title}</h4>
              <p>Complaint: ${item.complaint || "No complaint provided"}</p>
              <p>${item.description}</p>
              <input type="text" name="incidentTitle" placeholder="Incident title" required />
            <textarea name="incidentSummary" rows="3" placeholder="Incident summary" required></textarea>
            <input type="text" name="stationName" placeholder="Police station name" required />
            <button type="submit" class="secondary-btn full-width">File FIR</button>
          </form>
        `
      )
      .join("");

    firPanel.querySelectorAll(".fir-form").forEach((form) => {
      form.addEventListener("submit", async (event) => {
        event.preventDefault();

        try {
          await fetch(`${API_BASE_URL}/firs`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              evidenceId: Number(form.dataset.id),
              incidentTitle: form.querySelector('input[name="incidentTitle"]').value.trim(),
              incidentSummary: form.querySelector('textarea[name="incidentSummary"]').value.trim(),
              stationName: form.querySelector('input[name="stationName"]').value.trim(),
              filedBy: getStoredUser().name
            })
          }).then(handleJsonResponse);

          setNotice("FIR filed successfully.", true);
          await refreshDashboardData();
        } catch (error) {
          setNotice(error.message, false);
        }
      });
    });
  }

  if (firRecords.length > 0) {
    firPanel.insertAdjacentHTML(
      "beforeend",
      firRecords
        .map(
          (fir) => `
            <div class="list-card">
              <h4>${fir.firNumber}</h4>
              <p>${fir.incidentTitle}</p>
              <p>Evidence: ${fir.evidenceTitle}</p>
              <span class="pill">${fir.status}</span>
            </div>
          `
        )
        .join("")
    );
  }
}

function renderLawyerPanel(evidenceRecords = [], firRecords = []) {
  const form = document.getElementById("caseForm");
  const options = document.getElementById("verifiedEvidenceOptions");
  const firSelect = document.getElementById("caseFirSelect");
  if (!form || !options || !firSelect) return;

  const verifiedEvidence = evidenceRecords.filter((item) => item.verified);
  firSelect.innerHTML =
    '<option value="">No FIR linked</option>' +
    firRecords
      .map((fir) => `<option value="${fir.id}">${fir.firNumber} - ${fir.incidentTitle}</option>`)
      .join("");

  options.innerHTML =
    verifiedEvidence.length === 0
      ? '<p class="empty-state">No verified evidence available yet.</p>'
      : verifiedEvidence
          .map(
            (item) => `
              <label class="checkbox-item">
                <input type="checkbox" value="${item.id}" />
                <span>
                  <strong>${item.title}</strong><br />
                  ${item.complaint || item.description || "No details provided"}
                </span>
              </label>
            `
          )
          .join("");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const selectedEvidence = Array.from(options.querySelectorAll('input[type="checkbox"]:checked')).map(
      (checkbox) => Number(checkbox.value)
    );

    try {
      await fetch(`${API_BASE_URL}/cases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: document.getElementById("caseTitle").value.trim(),
          summary: document.getElementById("caseSummary").value.trim(),
          lawyerNotes: document.getElementById("caseLawyerNotes").value.trim(),
          evidenceIds: selectedEvidence,
          firId: document.getElementById("caseFirSelect").value || null,
          lawyerName: getStoredUser().name
        })
      }).then(handleJsonResponse);

      form.reset();
      setMessage("caseMessage", "Case created successfully.", true);
      await refreshDashboardData();
    } catch (error) {
      setMessage("caseMessage", error.message, false);
    }
  });
}

function renderJudgePanel(caseRecords = [], evidenceRecords = [], firRecords = []) {
  const panel = document.getElementById("judgeCasePanel");
  if (!panel) return;

  if (caseRecords.length === 0) {
    panel.innerHTML = '<p class="empty-state">No cases available for review.</p>';
    return;
  }

  panel.innerHTML = caseRecords
    .map(
      (item) => {
        const linkedEvidence = evidenceRecords.filter((record) => item.evidenceIds.includes(record.id));
        const linkedFir = firRecords.find((record) => record.id === item.firId);

        return `
        <form class="list-card verdict-form" data-id="${item.id}">
          <h4>${item.title}</h4>
          <p>${item.summary}</p>
          <p>FIR: ${linkedFir ? `${linkedFir.firNumber} - ${linkedFir.incidentTitle}` : item.firNumber || "Not linked"}</p>
          <p>Lawyer Notes: ${item.lawyerNotes || "No notes added."}</p>
          <p>Evidence Count: ${item.linkedEvidenceCount || item.evidenceIds.length}</p>
          <div class="checkbox-grid">
            ${linkedEvidence
              .map(
                (evidence) => `
                  <div class="list-card">
                    <h5>${evidence.title}</h5>
                    <p>${evidence.description}</p>
                    <p><a href="${buildFileUrl(evidence.filePath)}" target="_blank" rel="noopener noreferrer">${evidence.fileName || "Open file"}</a></p>
                  </div>
                `
              )
              .join("")}
          </div>
          <span class="pill ${item.closed ? "" : "pending"}">${item.status}</span>
          <label>
            Decision
            <select name="decision">
              <option value="Pending" ${item.decision === "Pending" ? "selected" : ""}>Pending</option>
              <option value="Convicted" ${item.decision === "Convicted" ? "selected" : ""}>Convicted</option>
              <option value="Acquitted" ${item.decision === "Acquitted" ? "selected" : ""}>Acquitted</option>
            </select>
          </label>
          <textarea rows="3" name="remarks" placeholder="Add judge remarks">${item.judgeRemarks || ""}</textarea>
          <label class="checkbox-item">
            <input type="checkbox" name="closeCase" ${item.closed ? "checked" : ""} />
            <span>Mark case as closed</span>
          </label>
          <button type="submit" class="secondary-btn full-width">Save Decision</button>
        </form>
      `;
      }
    )
    .join("");

  panel.querySelectorAll(".verdict-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const decision = form.querySelector('select[name="decision"]').value;
      const remarks = form.querySelector('textarea[name="remarks"]').value.trim();
      const closeCase = form.querySelector('input[name="closeCase"]').checked;

      try {
        await fetch(`${API_BASE_URL}/cases/${form.dataset.id}/verdict`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            remarks,
            closeCase,
            judgeName: getStoredUser().name
          })
        }).then(handleJsonResponse);

        setNotice("Judge decision recorded successfully.", true);
        await refreshDashboardData();
      } catch (error) {
        setNotice(error.message, false);
      }
    });
  });
}

async function renderAdminPanel(users = []) {
  const panel = document.getElementById("adminUsersPanel");
  const createForm = document.getElementById("adminCreateUserForm");
  if (!panel || !createForm) return;

  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
      await fetch(`${API_BASE_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: document.getElementById("adminNewUserName").value.trim(),
          email: document.getElementById("adminNewUserEmail").value.trim(),
          password: document.getElementById("adminNewUserPassword").value.trim(),
          role: document.getElementById("adminNewUserRole").value
        })
      }).then(handleJsonResponse);

      createForm.reset();
      setMessage("adminUserMessage", "User created successfully.", true);
      await refreshDashboardData();
    } catch (error) {
      setMessage("adminUserMessage", error.message, false);
    }
  });

  panel.innerHTML = users
    .map(
      (user) => `
        <form class="list-card user-role-form" data-id="${user.id}">
          <h4>${user.name}</h4>
          <p>${user.email}</p>
          <p>Wallet: ${user.walletAddress || "Not connected"}</p>
          <label>
            Role
            <select name="role">
              ${ROLES.map(
                (role) => `<option value="${role}" ${role === user.role ? "selected" : ""}>${role}</option>`
              ).join("")}
            </select>
          </label>
          <button type="submit" class="secondary-btn full-width">Update Role</button>
          <button type="button" class="ghost-button full-width delete-user-btn" data-id="${user.id}">Delete User</button>
        </form>
      `
    )
    .join("");

  panel.querySelectorAll(".user-role-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const role = form.querySelector('select[name="role"]').value;

      try {
        const data = await fetch(`${API_BASE_URL}/users/${form.dataset.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role })
        }).then(handleJsonResponse);

        const currentUser = getStoredUser();
        if (currentUser.id === data.user.id) {
          updateStoredUser({ role: data.user.role });
          document.getElementById("dashboardUserRole").textContent = data.user.role;
        }

        setNotice("User role updated successfully.", true);
        await refreshDashboardData();
      } catch (error) {
        setNotice(error.message, false);
      }
    });
  });

  panel.querySelectorAll(".delete-user-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await fetch(`${API_BASE_URL}/users/${button.dataset.id}`, {
          method: "DELETE"
        }).then(handleJsonResponse);

        if (Number(button.dataset.id) === getStoredUser().id) {
          logout();
          return;
        }

        setNotice("User deleted successfully.", true);
        await refreshDashboardData();
      } catch (error) {
        setNotice(error.message, false);
      }
    });
  });
}

function renderEvidenceFeed(records = [], role = "") {
  const evidenceList = document.getElementById("evidenceList");
  if (!evidenceList) return;

  const visibleRecords =
    role === "Lawyer" || role === "Judge" ? records.filter((item) => item.verified) : records;

  if (visibleRecords.length === 0) {
    evidenceList.innerHTML = '<p class="empty-state">No evidence uploaded yet.</p>';
    return;
  }

  evidenceList.innerHTML = visibleRecords
    .map(
      (item) => `
        <div class="list-card">
          <h4>${item.title}</h4>
          <p>Source: ${item.uploadSource || "Citizen"}</p>
          <p>Complaint: ${item.complaint || "No complaint filed"}</p>
          <p>${item.description || "No evidence notes"}</p>
          <p>Type: ${item.type}</p>
          <p>File: ${item.filePath ? `<a href="${buildFileUrl(item.filePath)}" target="_blank" rel="noopener noreferrer">${item.fileName || "Open file"}</a>` : "No file uploaded"}</p>
          <p>Tx Hash: ${item.blockchainTxHash ? shortenText(item.blockchainTxHash, 18) : "Not stored on-chain"}</p>
          <span class="pill ${item.verified ? "" : "pending"}">${item.status}</span>
        </div>
      `
    )
    .join("");
}

function renderCaseFeed(records = []) {
  const caseList = document.getElementById("caseList");
  if (!caseList) return;

  if (records.length === 0) {
    caseList.innerHTML = '<p class="empty-state">No cases created yet.</p>';
    return;
  }

  caseList.innerHTML = records
    .map(
      (item) => `
        <div class="list-card">
          <h4>${item.title}</h4>
          <p>${item.summary}</p>
          <p>FIR: ${item.firNumber || "Not linked"}</p>
          <p>Lawyer: ${item.lawyerName || "Not assigned"}</p>
          <p>Lawyer Notes: ${item.lawyerNotes || "No notes added"}</p>
          <p>Decision: ${item.decision || "Pending"}</p>
          <p>Judge Remarks: ${item.judgeRemarks || "No remarks"}</p>
          <span class="pill ${item.closed ? "" : "pending"}">${item.status}</span>
        </div>
      `
    )
    .join("");
}

async function connectWallet() {
  if (!window.ethereum) {
    return { success: false, message: "MetaMask was not detected. Please install MetaMask first." };
  }

  try {
    if (window.ethereum.request) {
      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }]
      });
    }

    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    const walletAddress = accounts[0];
    localStorage.setItem("justicechainWalletAddress", walletAddress);
    restoreWalletLabels();
    return { success: true, message: `Wallet connected: ${walletAddress}` };
  } catch (error) {
    return { success: false, message: error.message || "Wallet connection failed." };
  }
}

async function disconnectWallet() {
  if (window.ethereum?.request) {
    try {
      await window.ethereum.request({
        method: "wallet_revokePermissions",
        params: [{ eth_accounts: {} }]
      });
    } catch (_error) {
      // Some MetaMask environments may not support revoking permissions programmatically.
    }
  }

  localStorage.removeItem("justicechainWalletAddress");
  restoreWalletLabels();
}

async function storeEvidenceOnBlockchain(data) {
  if (!window.ethereum) {
    throw new Error("MetaMask is required for blockchain submissions.");
  }

  if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS.includes("PASTE_DEPLOYED")) {
    throw new Error("Update CONTRACT_ADDRESS in frontend/script.js after deploying the contract.");
  }

  const provider = new ethers.providers.Web3Provider(window.ethereum);
  const signer = provider.getSigner();
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

  const transaction = await contract.storeEvidence(data);
  const receipt = await transaction.wait();
  const latestCount = await contract.evidenceCount();

  return {
    transactionHash: receipt.transactionHash,
    recordId: Number(latestCount)
  };
}

async function syncUserWalletToBackend(userId, walletAddress) {
  if (!userId || !walletAddress) return;

  try {
    await fetch(`${API_BASE_URL}/users/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ walletAddress })
    }).then(handleJsonResponse);
  } catch (_error) {
    // Wallet sync is helpful but should not block the UI if the backend is unavailable.
  }
}

function getStoredWalletAddress() {
  return localStorage.getItem("justicechainWalletAddress") || "";
}

function getStoredUser() {
  const rawUser = localStorage.getItem("justicechainUser");
  return rawUser ? JSON.parse(rawUser) : null;
}

function updateStoredUser(nextFields) {
  const existingUser = getStoredUser();
  if (!existingUser) return;
  localStorage.setItem("justicechainUser", JSON.stringify({ ...existingUser, ...nextFields }));
}

function restoreWalletLabels() {
  ["walletAddress", "registerWalletDisplay", "dashboardWalletAddress"].forEach(updateWalletElement);
}

function updateWalletElement(elementId) {
  const element = document.getElementById(elementId);
  if (!element) return;
  element.textContent = getStoredWalletAddress() || "Not connected";
}

function logout() {
  localStorage.removeItem("justicechainUser");
  sessionStorage.removeItem("justicechainLoggedIn");
  window.location.href = "login.html";
}

function setMessage(elementId, message, isSuccess) {
  const element = document.getElementById(elementId);
  if (!element) return;
  element.textContent = message;
  element.style.color = isSuccess ? "var(--success)" : "var(--danger)";
}

function setNotice(message, isSuccess) {
  const notice = document.getElementById("dashboardNotice");
  if (!notice) return;
  notice.textContent = message;
  notice.style.color = isSuccess ? "var(--success)" : "var(--danger)";
}

async function fetchJson(url) {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

async function handleJsonResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

function shortenText(value, maxLength) {
  if (!value || value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}...`;
}

function buildFileUrl(filePath) {
  if (!filePath) return "#";
  if (filePath.startsWith("http")) return filePath;
  return `http://localhost:5000${filePath}`;
}
