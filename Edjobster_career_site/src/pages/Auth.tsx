import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff } from "lucide-react";
import api from "@/api/axios";

const Auth = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [passwordRequirements, setPasswordRequirements] = useState({
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasNumber: false,
    hasSpecialChar: false,
  });

  // useEffect(() => {
  //   supabase.auth.getSession().then(({ data: { session } }) => {
  //     if (session) {
  //       navigate("/dashboard");
  //     }
  //   });
  // }, [navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await api.post("/account/sign-in/", {
        username: signInEmail,
        password: signInPassword,
        role: "C",
      });

      // Store tokens and user data from the response
      const { access, refresh, account, company } = response.data;
      
      if (access) {
        localStorage.setItem('access_token', access);
        localStorage.setItem('refresh_token', refresh);
        localStorage.setItem('user', JSON.stringify(account));
        localStorage.setItem('company', JSON.stringify(company));
      }

      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (error: any) {
      const errorMessage = error.response?.data?.msg || "Failed to sign in";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!forgotPasswordMode) {
      setForgotPasswordMode(true);
      return;
    }

    if (!signInEmail) {
      toast.error("Please enter your email address");
      return { code: 400, msg: "Email is required" };
    }

    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signInEmail)) {
      toast.error("Please enter a valid email address");
      return { code: 400, msg: "Invalid email format" };
    }

    try {
      setLoading(true);
      const response = await api.post("/account/forgot-password/", {
        email: signInEmail,
        role: "C",
      });
      
      // Show success message
      toast.success(response.data.msg);
      setForgotPasswordMode(false);
      return response.data;
    } catch (error: any) {
      const errorResponse = error?.response?.data;
      toast.error(errorResponse?.msg || "An error occurred");
      return errorResponse;
    } finally {
      setLoading(false);
    }
  };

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

  const handleSignUpPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPassword = e.target.value;
    setSignUpPassword(newPassword);
    setPasswordError(validatePassword(newPassword));
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationError = validatePassword(signUpPassword);
    if (validationError) {
      setPasswordError(validationError);
      toast.error(validationError);
      return;
    }

    setLoading(true);

    try {
      // Call backend sign-up API
      const response = await api.post("/account/candidate-sign-up/", {
        first_name: firstName,
        last_name: lastName,
        email: signUpEmail,
        password: signUpPassword,
        // role: "C",
      });

      const { access, refresh, account, company, message,msg,code } = response.data || {};
      // console.log(response);
      if (access) {
        localStorage.setItem('access_token', access);
        localStorage.setItem('refresh_token', refresh);
        if (account) localStorage.setItem('user', JSON.stringify(account));
        if (company) localStorage.setItem('company', JSON.stringify(company));
        toast.success("Account created! Welcome.");
        navigate("/dashboard");
      } else {
        toast.success(message || msg || "Account created successfully! Please check your email to verify.");
        if (code === 200){
        setFirstName("");
        setLastName("");
        setSignUpEmail("");
        setSignUpPassword("");
        navigate("/auth");
        // document.querySelector('button[data-state="active"][data-value="signin"]')?.click(); // Switch to sign-in tab
        }
        
      }
    } catch (error: any) {
      const apiMessage = error?.response?.data?.message;
      toast.error(apiMessage || error.message || msg || "Failed to sign up");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-accent/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Edjobster</CardTitle>
          <CardDescription>Your next big opportunity starts here</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="signin">
              {forgotPasswordMode ? (
                <div className="space-y-6">
                  <div className="text-center space-y-1">
                    <h3 className="text-xl font-semibold tracking-tight">Reset Password</h3>
                    <p className="text-sm text-muted-foreground">Enter your email to receive a password reset link</p>
                  </div>
                  
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="forgot-email" className="text-sm font-medium">Email Address</Label>
                        <Input
                          id="forgot-email"
                          type="email"
                          placeholder="your@email.com"
                          value={signInEmail}
                          onChange={(e) => setSignInEmail(e.target.value)}
                          required
                          autoFocus
                          className="h-10 text-sm py-2.5"
                        />
                      </div>
                      
                      <Button 
                        type="submit" 
                        className="w-full h-10 text-sm font-medium" 
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending...
                          </>
                        ) : 'Send Reset Link'}
                      </Button>
                      
                      <div className="text-center pt-2">
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setForgotPasswordMode(false)}
                          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          ← Back to sign in
                        </Button>
                      </div>
                    </div>
                  </form>
                </div>
              ) : (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      placeholder="your@email.com"
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="signin-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={signInPassword}
                        onChange={(e) => setSignInPassword(e.target.value)}
                        required
                        className="pr-10"
                      />
                      <button
                        type="button"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1} // Prevent focusing on the button when toggling
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Sign In
                  </Button>
                  <div className="text-center mt-2">
                    <button 
                      type="button" 
                      onClick={handleForgotPassword}
                      className="text-sm font-medium text-primary hover:underline underline-offset-2 transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                </form>
              )}
            </TabsContent>
            
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-first-name">First Name</Label>
                  <Input
                    id="signup-first-name"
                    type="text"
                    placeholder="John"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-last-name">Last Name</Label>
                  <Input
                    id="signup-last-name"
                    type="text"
                    placeholder="Doe"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="your@email.com"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="signup-password"
                      type={showSignUpPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={signUpPassword}
                      onChange={handleSignUpPasswordChange}
                      required
                      minLength={8}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                      tabIndex={-1}
                    >
                      {showSignUpPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {signUpPassword && (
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
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Create Account
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
