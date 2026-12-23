import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Alert, Form, Input, Button, Typography, Card } from "antd";
import dayjs from "dayjs";

import { MailOutlined, LockOutlined } from "@ant-design/icons";

import "./Login.css";
import { useAuth } from "../../contexts/AuthContext";
import { getCookie, setCookie } from "../../helpers/cookies";
import { getSafeRedirect, saveSession } from "../../helpers/session";
import { loginUser } from "../../services/authApi";
import { getErrorMessage, getErrors } from "../../services/http";

const { Title, Text } = Typography;

// The Java backend has no Google login yet
const GOOGLE_LOGIN_ENABLED = false;

interface ILock {
  reason: string;
  /** Empty when only an admin can end it. */
  until: string;
}

const Login = () => {
  const [loading, setLoading] = useState(false);
  const [lock, setLock] = useState<ILock | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshMe } = useAuth();
  const redirectTo = getSafeRedirect(searchParams.get("redirect"));
  const backendV1 = import.meta.env.VITE_BACKEND_V1;

  useEffect(() => {
    const checkAuth = async () => {
      if (GOOGLE_LOGIN_ENABLED) {
        const params = new URLSearchParams(window.location.search);
        const accessToken = params.get("accessToken");
        const refreshToken = params.get("refreshToken");
        const userId = params.get("userId");
        const userSlug = params.get("userSlug");
        const error = params.get("error");

        if (error) {
          if (error === "account_exists_local") {
            toast.error("Email already registered. Please login with email.");
          } else if (error === "inactive_account") {
            toast.error("Your account is inactive. Please contact support.");
          } else {
            toast.error("Google login failed. Please try again.");
          }
          window.history.replaceState({}, document.title, "/login");
          return;
        }

        if (accessToken && refreshToken && userId && userSlug) {
          setCookie("userId", userId, 3);
          setCookie("userSlug", userSlug, 3);
          setCookie("accessToken", accessToken, 3);
          setCookie("refreshToken", refreshToken, 90);
          navigate("/");
          return;
        }
      }

      // A refresh token alone cannot be exchanged for a new access token
      if (getCookie("accessToken")) {
        navigate(redirectTo, { replace: true });
      }
    };
    checkAuth();
  }, [navigate, redirectTo]);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    setLock(null);

    try {
      saveSession(await loginUser(values.email, values.password));
      await refreshMe();

      navigate(redirectTo, { replace: true });
    } catch (error) {
      const [code, reason = "", until = ""] = getErrors(error);
      if (code === "USER_LOCKED") {
        setLock({ reason, until });
      } else {
        toast.error(getErrorMessage(error, "Login failed. Please try again."));
      }
    }

    setLoading(false);
  };

  const onGoogleLogin = () => {
    window.location.href = `${backendV1}/auth/google`;
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <Card className="login-card">
          <div className="login-header">
            <Title level={2}>Sign In</Title>
            <Text type="secondary">
              Welcome back — please login to your account
            </Text>
          </div>

          {lock && (
            <Alert
              type="error"
              showIcon
              role="alert"
              className="mb-4!"
              title="Tài khoản của bạn đang bị khoá"
              description={
                <>
                  {lock.reason && (
                    <div className="break-words">Lý do: {lock.reason}</div>
                  )}
                  <div>
                    {lock.until
                      ? `Mở lại lúc ${dayjs(lock.until).format("HH:mm DD/MM/YYYY")}`
                      : "Khoá đến khi quản trị viên mở lại"}
                  </div>
                </>
              }
            />
          )}

          <Form layout="vertical" onFinish={onFinish}>
            <Form.Item
              name="email"
              label="Email"
              rules={[
                { required: true, message: "Please input your email!" },
                { type: "email", message: "Invalid email format!" },
              ]}
            >
              <Input
                prefix={<MailOutlined />}
                placeholder="Enter your email"
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[
                { required: true, message: "Please input your password!" },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </Form.Item>

            <div className="login-forgot-password-wrap">
              <Link
                to="/forgot-password"
                className="login-forgot-password-link"
              >
                Forgot password?
              </Link>
            </div>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                className="login-btn"
                loading={loading}
              >
                Sign In
              </Button>
            </Form.Item>
          </Form>

          {GOOGLE_LOGIN_ENABLED && (
            <>
              <div className="login-divider">or</div>

              <Button
                type="default"
                className="login-btn login-btn-google"
                onClick={onGoogleLogin}
              >
                Continue with Google
              </Button>
            </>
          )}

          <div className="login-footer">
            <Text>
              Don't have an account?{" "}
              <Link to="/register" className="login-register-link">
                Create account
              </Link>
            </Text>
          </div>
        </Card>
      </div>

      <div className="login-right">
        <img
          src="https://tse2.mm.bing.net/th/id/OIP.72scEC-MnZHG0HmET3ASVQHaEo?w=474&h=474&c=7&p=0"
          alt="Scenery"
          className="login-image"
        />
      </div>
    </div>
  );
};

export default Login;
