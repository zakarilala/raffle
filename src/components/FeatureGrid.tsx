
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Smartphone, 
  CreditCard, 
  Brain, 
  Users, 
  Shield, 
  BarChart3,
  MessageSquare,
  Globe,
  Zap
} from "lucide-react";

const FeatureGrid = () => {
  const features = [
    {
      icon: CreditCard,
      title: "Intégration Mvola",
      description: "API native sécurisée avec webhook en temps réel et réconciliation automatique des transactions.",
      badge: "API Officielle",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      icon: Brain,
      title: "Assistant IA ChatGPT 4o Mini",
      description: "Optimisation automatique des descriptions, tarification intelligente et suggestions personnalisées.",
      badge: "IA Avancée",
      gradient: "from-purple-500 to-pink-500"
    },
    {
      icon: Users,
      title: "Gestion Collaborative",
      description: "Rôles granulaires, délégation d'accès et audit complet des actions pour une gestion d'équipe.",
      badge: "Team Management",
      gradient: "from-green-500 to-emerald-500"
    },
    {
      icon: Smartphone,
      title: "Mobile-First Madagascar",
      description: "Interface optimisée pour 92% de pénétration mobile avec notifications SMS prioritaires.",
      badge: "Local",
      gradient: "from-orange-500 to-red-500"
    },
    {
      icon: Shield,
      title: "Sécurité & Conformité",
      description: "Chiffrement AES-256, 2FA obligatoire et conformité GDPR malgache avec archivage 10 ans.",
      badge: "Certifié",
      gradient: "from-indigo-500 to-blue-500"
    },
    {
      icon: BarChart3,
      title: "Analytics Avancées",
      description: "Tableaux de bord temps réel, prédiction de participation et reporting automatisé.",
      badge: "Analytics",
      gradient: "from-teal-500 to-green-500"
    },
    {
      icon: MessageSquare,
      title: "Communication Multi-canal",
      description: "SMS automatiques, intégration Facebook et notifications push pour engagement maximal.",
      badge: "Omnicanal",
      gradient: "from-pink-500 to-rose-500"
    },
    {
      icon: Globe,
      title: "Géolocalisation",
      description: "Carte interactive des tombolas actives avec filtrage par proximité et catégorie.",
      badge: "Géo",
      gradient: "from-cyan-500 to-blue-500"
    },
    {
      icon: Zap,
      title: "Performance Optimisée",
      description: "Architecture Firebase scalable supportant 500 transactions simultanées sans dégradation.",
      badge: "High Performance",
      gradient: "from-yellow-500 to-orange-500"
    }
  ];

  return (
    <section id="features" className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <Badge className="mb-4 bg-gradient-to-r from-blue-100 to-purple-100 text-blue-700 border-0">
            Fonctionnalités Avancées
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Tout ce dont vous avez besoin pour réussir
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Une plateforme complète qui combine les meilleures pratiques internationales 
            avec les spécificités du marché malgache.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="group hover:shadow-xl transition-all duration-300 border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between mb-4">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-r ${feature.gradient} group-hover:scale-110 transition-transform`}>
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {feature.badge}
                  </Badge>
                </div>
                <CardTitle className="text-xl text-gray-900 group-hover:text-blue-600 transition-colors">
                  {feature.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-gray-600 leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeatureGrid;
