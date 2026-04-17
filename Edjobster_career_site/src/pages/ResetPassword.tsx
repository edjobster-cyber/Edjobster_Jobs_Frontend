import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff } from "lucide-react";
import api from "@/api/axios";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [passwordRequirements, setPasswordRequirements] = useState({
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasNumber: false,
    hasSpecialChar: false,
  });

  const token = searchParams.get("token");
  const role = "C"; // Default role for candidates

  useEffect(() => {
    if (!token) {
      toast.error("Invalid or missing reset token");
      navigate("/auth");
    }
  }, [token, navigate]);

  const validatePassword = (pass: string) => {
    const newRequirements = {
      minLength: pass.length >= 8,
      hasUppercase: /[A-Z]/.test(pass),
      hasLowercase: /[a-z]/.test(pass),
      hasNumber: /[0-9]/.test(pass),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(pass),
    };
    
    setPasswordRequirements(newRequirements);
    
    const strength = Object.values(newRequirements).filter(Boolean).length;
    setPasswordStrength(strength);
    
    if (!newRequirements.minLength) {
      return "Password must be at least 8 characters long";
    }
    if (!newRequirements.hasUppercase) {
      return "Password must contain at least one uppercase letter";
    }
    if (!newRequirements.hasLowercase) {
      return "Password must contain at least one lowercase letter";
    }
    if (!newRequirements.hasNumber) {
      return "Password must contain at least one number";
    }
    if (!newRequirements.hasSpecialChar) {
      return "Password must contain at least one special character";
    }
    return "";
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPassword = e.target.value;
    setPassword(newPassword);
    setPasswordError(validatePassword(newPassword));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationError = validatePassword(password);
    if (validationError) {
      setPasswordError(validationError);
      toast.error(validationError);
      return;
    }
    
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      await api.post("/account/reset-password/", {
        token,
        password,
        role,
      });
      
      toast.success("Password reset successfully! You can now sign in with your new password.");
      navigate("/auth");
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Failed to reset password";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Reset Your Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  value={password}
                  onChange={handlePasswordChange}
                  required
                  minLength={8}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {password && (
                <div className="mt-2 space-y-1">
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${
                        passwordStrength <= 2 
                          ? 'bg-red-500' 
                          : passwordStrength <= 4 
                            ? 'bg-yellow-500' 
                            : 'bg-green-500'
                      }`}
                      style={{ width: `${(passwordStrength / 5) * 100}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p className={passwordRequirements.minLength ? 'text-green-600' : ''}>
                      • At least 8 characters {passwordRequirements.minLength ? '✓' : ''}
                    </p>
                    <p className={passwordRequirements.hasUppercase ? 'text-green-600' : ''}>
                      • At least one uppercase letter {passwordRequirements.hasUppercase ? '✓' : ''}
                    </p>
                    <p className={passwordRequirements.hasLowercase ? 'text-green-600' : ''}>
                      • At least one lowercase letter {passwordRequirements.hasLowercase ? '✓' : ''}
                    </p>
                    <p className={passwordRequirements.hasNumber ? 'text-green-600' : ''}>
                      • At least one number {passwordRequirements.hasNumber ? '✓' : ''}
                    </p>
                    <p className={passwordRequirements.hasSpecialChar ? 'text-green-600' : ''}>
                      • At least one special character {passwordRequirements.hasSpecialChar ? '✓' : ''}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  tabIndex={-1}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Reset Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;
