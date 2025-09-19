
import { TrendingUp, Users, Trophy, Zap } from "lucide-react";

const StatsSection = () => {
  const stats = [
    {
      icon: Users,
      value: "1.2M+",
      label: "Utilisateurs Mobile",
      description: "Potentiels à Madagascar"
    },
    {
      icon: Trophy,
      value: "70%",
      label: "Réduction Temps",
      description: "De gestion manuelle"
    },
    {
      icon: Zap,
      value: "3 clics",
      label: "Processus Paiement",
      description: "Workflow optimisé"
    },
    {
      icon: TrendingUp,
      value: "500",
      label: "Transactions/min",
      description: "Capacité système"
    }
  ];

  return (
    <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Plateforme Conçue pour Madagascar
          </h2>
          <p className="text-blue-100 text-lg max-w-2xl mx-auto">
            Développée spécifiquement pour répondre aux besoins du marché malgache 
            avec les standards internationaux de sécurité et performance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl mb-4">
                <stat.icon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-3xl md:text-4xl font-bold text-white mb-2">{stat.value}</h3>
              <p className="text-white font-semibold mb-1">{stat.label}</p>
              <p className="text-blue-100 text-sm">{stat.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
