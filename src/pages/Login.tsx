
import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/Header";
import { Globe, AlertCircle, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showResendConfirmation, setShowResendConfirmation] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const { signIn, resendConfirmation, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Check for auth errors in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(location.hash.substring(1));
    const error = urlParams.get('error');
    const errorDescription = urlParams.get('error_description');
    
    if (error === 'access_denied' && errorDescription?.includes('expired')) {
      setErrors({
        general: "Le lien de confirmation a expiré. Veuillez demander un nouveau lien de confirmation ou essayez de vous connecter directement."
      });
    }
  }, [location]);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    if (!email.trim()) {
      newErrors.email = "L'email est requis";
    }
    
    if (!password) {
      newErrors.password = "Le mot de passe est requis";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setShowResendConfirmation(false);
    setErrors({});

    try {
      await signIn(email, password);
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Login error:", error);
      
      if (error.message === 'Email not confirmed') {
        setShowResendConfirmation(true);
        setErrors({
          general: "Votre email n'est pas encore confirmé. Cliquez sur le bouton ci-dessous pour renvoyer l'email de confirmation."
        });
      } else if (error.message === 'Invalid login credentials') {
        setErrors({
          general: "Email ou mot de passe incorrect. Vérifiez vos identifiants et réessayez."
        });
      } else {
        setErrors({
          general: "Erreur de connexion. Veuillez réessayer."
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email) {
      setErrors({ email: "Veuillez entrer votre email pour renvoyer la confirmation" });
      return;
    }
    
    setResendingConfirmation(true);
    try {
      await resendConfirmation(email);
      setShowResendConfirmation(false);
      setErrors({});
    } catch (error) {
      console.error("Resend confirmation error:", error);
      setErrors({
        general: "Erreur lors de l'envoi de l'email de confirmation. Veuillez réessayer."
      });
    } finally {
      setResendingConfirmation(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      <div className="container mx-auto px-4 py-20">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl mb-4">
              <Globe className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold">Se connecter</h1>
            <p className="text-gray-600">Accédez à votre compte RaffleMada</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Connexion</CardTitle>
              <CardDescription>
                Entrez vos identifiants pour vous connecter
              </CardDescription>
            </CardHeader>
            <CardContent>
              {errors.general && (
                <Alert className="mb-4" variant={showResendConfirmation ? "default" : "destructive"}>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {errors.general}
                    {showResendConfirmation && (
                      <Button
                        variant="link"
                        className="p-0 h-auto ml-1 text-blue-600"
                        onClick={handleResendConfirmation}
                        disabled={resendingConfirmation}
                      >
                        {resendingConfirmation ? "Envoi..." : "Renvoyer l'email de confirmation"}
                      </Button>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="votre@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={errors.email ? "border-red-500" : ""}
                  />
                  {errors.email && (
                    <p className="text-sm text-red-500">{errors.email}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className={errors.password ? "border-red-500" : ""}
                  />
                  {errors.password && (
                    <p className="text-sm text-red-500">{errors.password}</p>
                  )}
                </div>

                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  disabled={loading}
                >
                  {loading ? "Connexion..." : "Se connecter"}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-gray-600">
                  Pas encore de compte ?{" "}
                  <Link to="/register" className="text-blue-600 hover:text-blue-700 font-medium">
                    S'inscrire
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Login;
