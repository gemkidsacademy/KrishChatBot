import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";

// --- Components ---

import AdminPanel from "./components/AdminPage";

//import AddDoctor from "./components/AddDoctorPage";
//import EditDoctor from "./components/EditDoctorPage";
//import ViewDoctors from "./components/ViewDoctors";
//import DeleteDoctor from "./components/DeleteDoctor";
import DemoChatbot from "./components/DemoChatbot";
import UsageDashboard from "./components/UsageDashboard";
import ChatbotSettings from "./components/ChatbotSettings";
import GuestChatbot from "./components/GuestChatbot";
import StudentPdfViewer from "./components/StudentPdfViewer";
import TeacherLoginPage from "./TeacherLoginPage";




// ----------------- Login Page -----------------
function LoginPage({
    setIsLoggedIn,
    setDoctorData,
    setSessionToken
}) {
  const [email, setEmail] = useState("");

  const [loginMode, setLoginMode] = useState("otp_only");
  const [loginMethod, setLoginMethod] = useState("otp");
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [timer, setTimer] = useState(0); // seconds left
  const [error, setError] = useState(null);
  
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  


  // NEW
  
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();
  const server =
    process.env.NODE_ENV === "development"
      ? "http://localhost:8000"
      : "https://krishbackend-production-9603.up.railway.app";
  

  const showOtp =
    loginMode === "otp_only" ||
    (loginMode === "both" && loginMethod === "otp");

  const showId =
    loginMode === "id_only" ||
    (loginMode === "both" && loginMethod === "id");
    useEffect(() => {
  setError(null);

  if (showId && !showOtp) {
    setEmail("");
    setOtp("");
    setOtpSent(false);
    setTimer(0);
  } else {
    setStudentId("");
    setPassword("");
  }
}, [showId, showOtp]);
    useEffect(() => {
  const fetchLoginSettings = async () => {
    try {
      const res = await fetch(`${server}/chatbot-login-settings`);
      const data = await res.json();
      console.log("Chatbot Settings:", data);

      setLoginMode(data.login_mode);
    } catch (err) {
      console.error(err);

      // fallback
      setLoginMode("otp_only");
    } finally {
      setLoadingSettings(false);
    }
  };

  fetchLoginSettings();
}, []);

  // ---------- OTP Timer ----------
  useEffect(() => {
    let interval = null;
    if (otpSent && timer > 0) {
      interval = setInterval(() => setTimer(prev => prev - 1), 1000);
    } else if (timer === 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [otpSent, timer]);
  if (loadingSettings) {
  return (
    <div style={styles.container}>
      Loading...
    </div>
  );
}
  const handleTeacherLogin = async () => {
  if (isLoggingIn) return;

  if (!studentId.trim()) {
    setError("Enter Student ID");
    return;
  }

  if (!password.trim()) {
    setError("Enter Password");
    return;
  }

  setIsLoggingIn(true);
  setError(null);

  try {
    const res = await fetch(`${server}/login-GemKidsAcademyChatbot`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        student_id: studentId.trim(),
        password: password.trim(),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.detail || "Login failed");
      setIsLoggingIn(false);
      return;
    }

    setDoctorData(data.user);
    setIsLoggedIn(true);
    setSessionToken(null);

    const role = (data.user.role || "").toUpperCase();

    if (role.includes("ADMIN")) {
      navigate("/AdminPanel");
    } else {
      navigate("/ChatBot");
    }

  } catch (err) {
    console.error(err);
    setError("Login failed");
    setIsLoggingIn(false);
  }
};

  // ---------- Generate OTP ----------
  const generateOtp = async () => {
    if (!email.trim()) return setError("Enter email");

    const formattedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formattedEmail)) return setError("Invalid email");

    try {
      const res = await fetch(`${server}/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formattedEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setOtpSent(true);
        setError(null);
        
        setTimer(300); // 5 minutes countdown
      } else {
        setError(data.detail || "Failed to generate OTP");
      }
    } catch (err) {
      setError("Server error while generating OTP");
    }
  };

  // ---------- Handle OTP Login ----------
  const handleLogin = async (e) => {
  e.preventDefault();

  if (isLoggingIn) return;
  setIsLoggingIn(true);
  setError(null);

  if (!otpSent) {
    await generateOtp();
    setIsLoggingIn(false);
    return;
  }

  if (!otp.trim()) {
    setError("Enter OTP");
    setIsLoggingIn(false);
    return;
  }

  try {
    const res = await fetch(`${server}/verify-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.trim(),
        otp: otp.trim(),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.detail || "Invalid OTP");
      setIsLoggingIn(false);
      return;
    }

    if (!data.user) {
      setError("Missing user data");
      setIsLoggingIn(false);
      return;
    }
    console.log("Doctor Data:", data.user);
    console.log("Doctor Data (JSON):", JSON.stringify(data.user, null, 2));

    setDoctorData(data.user);
    setIsLoggedIn(true);
    setSessionToken(null);

    // Check whether the user is an admin
    const role = (data.user.role || "").toUpperCase();

    if (role.includes("ADMIN")) {
      navigate("/AdminPanel");
    } else {
      navigate("/ChatBot");
    }

  } catch (err) {
    console.error(err);
    setError("Login failed. Try again.");
    setIsLoggingIn(false);
  }
};
console.log("loginMode =", loginMode);

  return (
  <div style={{ 
      ...styles.container,
      flexDirection: "column" // ensures logo appears above
  }}>

    {/* ⭐ LOGO ABOVE LOGIN CARD ⭐ */}
    <img
      src="https://gemkidsacademy.com.au/wp-content/uploads/2024/10/cropped-logo-4-1.png"
      alt="Gem Kids Academy"
      style={{ width: "180px", marginBottom: "20px" }}
    />

    <form
  style={styles.loginBox}
  onSubmit={(e) => {
    if (showId) {
      e.preventDefault();
      handleTeacherLogin();
    } else {
      handleLogin(e);
    }
  }}
>

  <h2>Student Login</h2>

  {loginMode === "both" && (
    <div style={styles.tabContainer}>
      <button
        type="button"
        style={{
          ...styles.tab,
          ...(loginMethod === "otp" ? styles.activeTab : {}),
        }}
        onClick={() => setLoginMethod("otp")}
      >
        OTP Login
      </button>

      <button
        type="button"
        style={{
          ...styles.tab,
          ...(loginMethod === "id" ? styles.activeTab : {}),
        }}
        onClick={() => setLoginMethod("id")}
      >
        ID Login
      </button>
    </div>
  )}

  <h3 style={{ marginTop: 20 }}>
    {showOtp ? "Login with OTP" : "Login with ID"}
  </h3>

  {showOtp && (
        <>
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={styles.input}
            disabled={otpSent}
          />

          {!otpSent && (
            <button
              type="button"
              onClick={generateOtp}
              style={{ ...styles.button, ...styles.gButton }}
            >
              Generate OTP
            </button>
          )}

          {otpSent && timer === 0 && (
            <button
              type="button"
              onClick={generateOtp}
              style={{ ...styles.button, background: "#ffc107" }}
            >
              Resend OTP
            </button>
          )}

          {otpSent && (
            <>
              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                style={styles.input}
              />

              {timer > 0 && (
                <p style={{ textAlign: "center" }}>
                  Resend OTP in{" "}
                  {Math.floor(timer / 60)
                    .toString()
                    .padStart(2, "0")}
                  :
                  {(timer % 60)
                    .toString()
                    .padStart(2, "0")}
                </p>
              )}
            </>
          )}
        </>
      )}
{showId && (
  <>
    <input
      type="text"
      placeholder="Student ID"
      value={studentId}
      onChange={(e) => setStudentId(e.target.value)}
      style={styles.input}
    />

    <input
      type="password"
      placeholder="Password"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      style={styles.input}
    />

    <button
      type="submit"
      disabled={isLoggingIn}
      style={{
        ...styles.button,
        ...styles.eButton,
        opacity: isLoggingIn ? 0.7 : 1,
        cursor: isLoggingIn ? "not-allowed" : "pointer",
      }}
    >
      {isLoggingIn ? "Logging in..." : "Login"}
    </button>
  </>
)}

      
      {showOtp && otpSent && (
      <button
        type="submit"
        disabled={otp.trim().length !== 6 || isLoggingIn}
        style={{
          ...styles.button,
          ...styles.eButton,
          opacity:
            otp.trim().length === 6 && !isLoggingIn ? 1 : 0.5,
          cursor:
            otp.trim().length === 6 && !isLoggingIn
              ? "pointer"
              : "not-allowed",
        }}
      >
        {isLoggingIn ? "Logging in..." : "Login"}
      </button>
    )}
      


      <button
        type="button"
        onClick={() => navigate("/")}
        style={{
          ...styles.button,
          ...styles.mButton,
          marginTop: "10px",
        }}
      >
        Continue As Guest
      </button>
    

      {error && <p style={styles.error}>{error}</p>}
    </form>
  </div>
);

}

// ----------------- Private Route -----------------
const PrivateRoute = ({ isLoggedIn, children }) => {
  return isLoggedIn ? children : <Navigate to="/login" replace />;
};

// ----------------- Main App -----------------
function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [doctorData, setDoctorData] = useState(null);
  const [_sessionToken, setSessionToken] = useState(null);

  useEffect(() => {
  document.title = "Gem AI";
}, []);

  return (
    <Router>
      <Routes>
        {/* Public guest chat is the home page; members log in at /login */}
        <Route path="/" element={<GuestChatbot />} />

        <Route
        path="/login"
        element={
          <LoginPage
            setIsLoggedIn={setIsLoggedIn}
            setDoctorData={setDoctorData}
            setSessionToken={setSessionToken}
          />
        }
      />

      <Route
        path="/teacher"
        element={
          <TeacherLoginPage
            setIsLoggedIn={setIsLoggedIn}
            setDoctorData={setDoctorData}
            setSessionToken={setSessionToken}
          />
        }
      />

        {/* Admin Routes */}
        <Route
          path="/AdminPanel"
          element={
            <PrivateRoute isLoggedIn={isLoggedIn}>
              <AdminPanel doctorData={doctorData} />
            </PrivateRoute>
          }
        />
        <Route path="/pdf-viewer" element={<StudentPdfViewer />} />

        {/*
        <Route path="/add-doctor" element={<PrivateRoute isLoggedIn={isLoggedIn}><AddDoctor /></PrivateRoute>} />
        <Route path="/edit-doctor" element={<PrivateRoute isLoggedIn={isLoggedIn}><EditDoctor /></PrivateRoute>} />
        <Route path="/view-doctors" element={<PrivateRoute isLoggedIn={isLoggedIn}><ViewDoctors /></PrivateRoute>} />
        <Route path="/delete-doctor" element={<PrivateRoute isLoggedIn={isLoggedIn}><DeleteDoctor /></PrivateRoute>} />
        */}
        {/* Chatbot Routes */}
        <Route path="/ChatBot" element={<DemoChatbot doctorData={doctorData} />} />
        <Route path="/usage-dashboard" element={<PrivateRoute isLoggedIn={isLoggedIn}><UsageDashboard /></PrivateRoute>} />
        <Route path="/guest-chatbot" element={<GuestChatbot />} />
        <Route path="/chatbot-settings" element={<PrivateRoute isLoggedIn={isLoggedIn}><ChatbotSettings /></PrivateRoute>} />
      </Routes>
    </Router>
  );
}

// ----------------- Styles -----------------
const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    background: "#f0f2f5",
  },

  loginBox: {
    padding: "30px",
    borderRadius: "8px",
    background: "#fff",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
    textAlign: "center",
    minWidth: "300px",
  },

  input: {
    width: "100%",
    padding: "10px",
    margin: "10px 0",
    borderRadius: "4px",
    border: "1px solid #ccc",
    fontSize: "16px",
  },

  button: {
    width: "99%",
    padding: "10px",
    marginTop: "10px",
    borderRadius: "4px",
    border: "none",
    color: "#fff",
    cursor: "pointer",
    fontSize: "16px",
  },

  // 🎨 CORRECT LOGO COLORS
  gButton: {
    backgroundColor: "rgb(219, 71, 45)",   // g (red-orange)
  },
  eButton: {
    backgroundColor: "rgb(0, 140, 200)",   // e (blue)
  },
  mButton: {
    backgroundColor: "rgb(242, 152, 52)",  // m (orange)
  },

  tabContainer: {
    display: "flex",
    marginBottom: "20px",
  },

  tab: {
    flex: 1,
    padding: "12px",
    cursor: "pointer",
    border: "1px solid #ddd",
    background: "#f5f5f5",
    fontWeight: "bold",
  },

  activeTab: {
    background: "rgb(0,140,200)",
    color: "#fff",
  },

  error: {
    color: "red",
    marginTop: "10px",
  },
};


export default App;
