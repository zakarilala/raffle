
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigate, Link } from "react-router-dom";
import Header from "@/components/Header";
import { Ticket, Calendar, Trophy } from "lucide-react";

interface TicketWithRaffle {
  id: string;
  ticket_number: number;
  created_at: string;
  raffle: {
    id: string;
    title: string;
    status: string;
    end_date: string;
    ticket_price: number;
    winner_id: string | null;
  };
}

const MyTickets = () => {
  const { user, loading: authLoading } = useAuth();
  const [tickets, setTickets] = useState<TicketWithRaffle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchMyTickets();
    }
  }, [user]);

  const fetchMyTickets = async () => {
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          id,
          ticket_number,
          created_at,
          raffle:raffles (
            id,
            title,
            status,
            end_date,
            ticket_price,
            winner_id
          )
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTickets(data || []);
    } catch (error) {
      console.error('Error fetching my tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return <div>Chargement...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const getStatusBadge = (status: string, winnerId: string | null) => {
    if (status === 'completed' && winnerId === user.id) {
      return <Badge className="bg-green-500">Gagnant</Badge>;
    }
    
    const statusConfig = {
      draft: { label: 'En préparation', variant: 'secondary' as const },
      active: { label: 'En cours', variant: 'default' as const },
      completed: { label: 'Terminée', variant: 'outline' as const },
      cancelled: { label: 'Annulée', variant: 'destructive' as const }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  // Group tickets by raffle
  const groupedTickets = tickets.reduce((acc, ticket) => {
    const raffleId = ticket.raffle.id;
    if (!acc[raffleId]) {
      acc[raffleId] = {
        raffle: ticket.raffle,
        tickets: []
      };
    }
    acc[raffleId].tickets.push(ticket);
    return acc;
  }, {} as Record<string, { raffle: any; tickets: TicketWithRaffle[] }>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Mes Tickets
          </h1>
          <p className="text-gray-600">
            Tous vos tickets de tombola et leur statut.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p>Chargement de vos tickets...</p>
          </div>
        ) : Object.keys(groupedTickets).length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Ticket className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun ticket acheté
              </h3>
              <p className="text-gray-600 mb-6">
                Explorez les tombolas actives et tentez votre chance !
              </p>
              <Link to="/" className="text-blue-600 hover:text-blue-700 font-medium">
                Découvrir les tombolas
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {Object.values(groupedTickets).map(({ raffle, tickets }) => (
              <Card key={raffle.id} className="overflow-hidden">
                <CardHeader className="bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg mb-1">{raffle.title}</CardTitle>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          Fin le {new Date(raffle.end_date).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="flex items-center">
                          <Ticket className="w-4 h-4 mr-1" />
                          {tickets.length} ticket{tickets.length > 1 ? 's' : ''}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      {getStatusBadge(raffle.status, raffle.winner_id)}
                      {raffle.status === 'completed' && raffle.winner_id === user.id && (
                        <div className="flex items-center text-green-600 text-sm mt-1">
                          <Trophy className="w-4 h-4 mr-1" />
                          Félicitations !
                        </div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className={`p-3 rounded-lg border text-center ${
                          raffle.status === 'completed' && raffle.winner_id === user.id
                            ? 'bg-green-50 border-green-200'
                            : 'bg-white border-gray-200'
                        }`}
                      >
                        <div className="font-mono font-bold text-lg">
                          #{ticket.ticket_number}
                        </div>
                        <div className="text-xs text-gray-600">
                          {new Date(ticket.created_at).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">
                        Total investi: <span className="font-semibold">
                          {(tickets.length * raffle.ticket_price).toLocaleString()} Ar
                        </span>
                      </span>
                      <Link 
                        to={`/raffle/${raffle.id}`}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Voir la tombola →
                      </Link>
                    </div>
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

export default MyTickets;
