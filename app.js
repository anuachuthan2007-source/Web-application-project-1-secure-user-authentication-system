const API = "http://localhost:3000/api";

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const dashboard = document.getElementById("dashboard");
const profile = document.getElementById("profile");
const message = document.getElementById("message");
const authSection = document.getElementById("authSection");

let currentUser = null;

document.getElementById("showRegister").onclick = () => {
  loginForm.hidden = true;
  registerForm.hidden = false;
  message.textContent = "";
};

document.getElementById("showLogin").onclick = () => {
  registerForm.hidden = true;
  loginForm.hidden = false;
  message.textContent = "";
};

registerForm.onsubmit = async (e) => {
  e.preventDefault();

  try {
    const response = await fetch(API + "/register", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        name: document.getElementById("name").value,
        email: document.getElementById("regEmail").value,
        password: document.getElementById("regPassword").value
      })
    });

    const data = await response.json();
    message.textContent = data.message;

    if (response.ok) {
      registerForm.reset();
      registerForm.hidden = true;
      loginForm.hidden = false;
    }
  } catch {
    message.textContent = "Server connection failed.";
  }
};

loginForm.onsubmit = async (e) => {
  e.preventDefault();

  try {
    const response = await fetch(API + "/login", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        email: document.getElementById("email").value,
        password: document.getElementById("password").value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      message.textContent = data.message;
      return;
    }

    sessionStorage.setItem("token", data.token);
    currentUser = data.user;
    showDashboard(data.user.name);

  } catch {
    message.textContent = "Server connection failed.";
  }
};

function showDashboard(name) {
  authSection.hidden = true;
  dashboard.hidden = false;
  profile.hidden = true;
  message.textContent = "";

  document.getElementById("welcome").textContent =
    "Welcome, " + name;
}

document.getElementById("profileBtn").onclick = () => {
  if (!currentUser) return;

  dashboard.hidden = true;
  profile.hidden = false;

  document.getElementById("profileName").textContent =
    currentUser.name;

  document.getElementById("profileEmail").textContent =
    currentUser.email;
};

document.getElementById("backDashboard").onclick = () => {
  profile.hidden = true;
  dashboard.hidden = false;
};

document.getElementById("logout").onclick = () => {
  sessionStorage.removeItem("token");

  currentUser = null;
  profile.hidden = true;
  dashboard.hidden = true;
  authSection.hidden = false;

  loginForm.reset();
  message.textContent = "Logged out successfully.";
};

document.getElementById("forgot").onclick = (e) => {
  e.preventDefault();
  message.textContent =
    "Password recovery will be added in the next phase.";
};
// Change Password Page
const changePassword = document.getElementById("changePassword");

document.getElementById("changePasswordBtn").onclick = () => {
  dashboard.hidden = true;
  changePassword.hidden = false;
  document.getElementById("passwordMessage").textContent = "";
};

// Back to Dashboard
document.getElementById("backFromPassword").onclick = () => {
  changePassword.hidden = true;
  dashboard.hidden = false;
};

// Update Password
document.getElementById("changePasswordForm").onsubmit = async (e) => {
  e.preventDefault();

  const oldPassword = document.getElementById("oldPassword").value;
  const newPassword = document.getElementById("newPassword").value;

  try {
    const response = await fetch(API + "/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + sessionStorage.getItem("token")
      },
      body: JSON.stringify({oldPassword, newPassword})
    });

    const data = await response.json();

    document.getElementById("passwordMessage").textContent = data.message;

    if (response.ok) {
      sessionStorage.removeItem("token");
      currentUser = null;

      document.getElementById("changePasswordForm").reset();
      changePassword.hidden = true;
      dashboard.hidden = true;
      authSection.hidden = false;
      loginForm.reset();
    }

  } catch {
    document.getElementById("passwordMessage").textContent =
      "Server connection failed.";
  }
};