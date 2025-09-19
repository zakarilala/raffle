import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigate, Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Plus, Edit, Eye } from "lucide-react";

interface Raffle {
  id: string;
  title: string;
  description: string;
  status: string;
  ticket_price: number;
  end_date: string;
  created_at: string;
  ticket_count: number;
  max_tickets: number;
}

const MyRaffles = () => {
  const { user, loading: authLoading } = useAuth();
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      fetchMyRaffles();
    }
  }, [user]);

  const fetchMyRaffles = async () => {
    try {
      const { data, error } = await supabase
        .from('raffles')
        .select(`
          id,
          title,
          description,
          status,
          ticket_price,
          end_date,
          created_at,
          max_tickets,
          tickets (count)
        `)
        .eq('organizer_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const processedRaffles = data?.map(raffle => ({
        ...raffle,
        ticket_count: raffle.tickets?.length || 0
      })) || [];

      setRaffles(processedRaffles);
    } catch (error) {
      console.error('Error fetching my raffles:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour supprimer une tombola
  const handleDelete = async (raffleId: string) => {
    if (!window.confirm("Voulez-vous vraiment supprimer cette tombola ? Cette action est irréversible.")) {
      return;
    }
    try {
      const { error } = await supabase.from('raffles').delete().eq('id', raffleId);
      if (error) throw error;
      setRaffles((prev) => prev.filter(r => r.id !== raffleId));
    } catch (error) {
      alert("Erreur lors de la suppression : " + (error as Error).message);
    }
  };

  if (authLoading) {
    return <div>Chargement...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { label: 'Brouillon', variant: 'secondary' as const },
      active: { label: 'Active', variant: 'default' as const },
      completed: { label: 'Terminée', variant: 'outline' as const },
      cancelled: { label: 'Annulée', variant: 'destructive' as const }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Mes Tombolas
            </h1>
            <p className="text-gray-600">
              Gérez toutes vos tombolas organisées.
            </p>
          </div>
          <Link to="/create-raffle">
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
              <Plus className="w-4 h-4 mr-2" />
              Nouvelle Tombola
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p>Chargement de vos tombolas...</p>
          </div>
        ) : raffles.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucune tombola créée
              </h3>
              <p className="text-gray-600 mb-6">
                Commencez par créer votre première tombola pour collecter des fonds ou organiser un événement.
              </p>
              <Link to="/create-raffle">
                <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Créer ma première tombola
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {raffles.map((raffle) => (
              <Card key={raffle.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start mb-2">
                    <CardTitle className="text-lg line-clamp-2">{raffle.title}</CardTitle>
                    {getStatusBadge(raffle.status)}
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-3">{raffle.description}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Prix du ticket</p>
                      <p className="font-semibold">{raffle.ticket_price.toLocaleString()} Ar</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Tickets vendus</p>
                      <p className="font-semibold">
                        {raffle.ticket_count}
                        {raffle.max_tickets && ` / ${raffle.max_tickets}`}
                      </p>
                    </div>
                  </div>

                  <div className="text-sm">
                    <p className="text-gray-600">Date de fin</p>
                    <p className="font-medium">
                      {new Date(raffle.end_date).toLocaleDateString('fr-FR')}
                    </p>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Link to={`/raffle/${raffle.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full">
                        <Eye className="w-4 h-4 mr-2" />
                        Voir
                      </Button>
                    </Link>
                    {raffle.status === 'draft' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => navigate(`/edit-raffle/${raffle.id}`)}
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Modifier
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleDelete(raffle.id)}
                        >
                          Supprimer
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRaffles;
