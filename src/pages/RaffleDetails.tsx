
import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import WinnerSelection from "@/components/WinnerSelection";
import RaffleParticipants from "@/components/RaffleParticipants";
import { Calendar, User, Ticket, Trophy, CreditCard, BarChart3, Clock, CheckCircle } from "lucide-react";

interface RaffleDetails {
  id: string;
  title: string;
  description: string;
  image_url: string;
  ticket_price: number;
  max_tickets: number;
  max_tickets_per_user: number;
  end_date: string;
  draw_date: string;
  status: string;
  organizer_id: string;
  winner_id: string;
  organizer: {
    full_name: string;
  };
  prizes: {
    name: string;
    description: string;
    value: number;
  }[];
  tickets: any[];
  user_tickets: any[];
}

const RaffleDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [raffle, setRaffle] = useState<RaffleDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [ticketCount, setTicketCount] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchRaffleDetails();
    }
  }, [id, user]);

  const fetchRaffleDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      // First fetch the raffle details
      const { data: raffleData, error: raffleError } = await supabase
        .from('raffles')
        .select(`
          id,
          title,
          description,
          image_url,
          ticket_price,
          max_tickets,
          max_tickets_per_user,
          end_date,
          draw_date,
          status,
          organizer_id,
          winner_id,
          organizer:profiles!organizer_id (
            full_name
          ),
          prizes (*),
          tickets (*)
        `)
        .eq('id', id)
        .single();

      if (raffleError) {
        console.error('Error fetching raffle:', raffleError);
        setError('Failed to load raffle details');
        return;
      }

      if (!raffleData) {
        setError('Raffle not found');
        return;
      }

      // Then fetch user tickets separately if user is logged in
      let userTickets: any[] = [];
      if (user) {
        try {
          const { data: userTicketsData, error: userTicketsError } = await supabase
            .from('tickets')
            .select('*')
            .eq('raffle_id', id)
            .eq('user_id', user.id);

          if (userTicketsError) {
            console.error('Error fetching user tickets:', userTicketsError);
          } else {
            userTickets = userTicketsData || [];
          }
        } catch (err) {
          console.error('Error in user tickets fetch:', err);
        }
      }

      setRaffle({
        ...raffleData,
        user_tickets: userTickets
      });
    } catch (error) {
      console.error('Error fetching raffle details:', error);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchaseTickets = async () => {
    if (!user) {
      toast({
        title: "Connexion requise",
        description: "Veuillez vous connecter pour acheter des tickets.",
        variant: "destructive",
      });
      return;
    }

    if (!raffle) return;

    const userTicketCount = raffle.user_tickets?.length || 0;
    if (userTicketCount + ticketCount > raffle.max_tickets_per_user) {
      toast({
        title: "Limite atteinte",
        description: `Vous ne pouvez acheter que ${raffle.max_tickets_per_user - userTicketCount} ticket(s) supplémentaire(s).`,
        variant: "destructive",
      });
      return;
    }

    setPurchasing(true);

    try {
      // Create transaction
      const { data: transaction, error: transactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          raffle_id: raffle.id,
          amount: raffle.ticket_price * ticketCount,
          ticket_count: ticketCount,
          status: 'pending'
        })
        .select()
        .single();

      if (transactionError) throw transactionError;

      // Create tickets - the ticket_number will be assigned automatically by the trigger
      const ticketsToInsert = Array.from({ length: ticketCount }, () => ({
        raffle_id: raffle.id,
        user_id: user.id,
        transaction_id: transaction.id,
        ticket_number: 1 // This will be overwritten by the trigger
      }));

      const { error: ticketsError } = await supabase
        .from('tickets')
        .insert(ticketsToInsert);

      if (ticketsError) throw ticketsError;

      // Update transaction status to completed (in real app, this would be done by payment webhook)
      const { error: updateError } = await supabase
        .from('transactions')
        .update({ status: 'completed' })
        .eq('id', transaction.id);

      if (updateError) throw updateError;

      toast({
        title: "Achat réussi",
        description: `Vous avez acheté ${ticketCount} ticket(s) avec succès !`,
      });

      // Refresh raffle details
      fetchRaffleDetails();
      setTicketCount(1);
    } catch (error: any) {
      console.error('Error purchasing tickets:', error);
      toast({
        title: "Erreur d'achat",
        description: error.message || "Une erreur est survenue lors de l'achat.",
        variant: "destructive",
      });
    } finally {
      setPurchasing(false);
    }
  };

  // Function to get a reliable placeholder image
  const getImageUrl = (url: string | null | undefined) => {
    if (!url || url.includes('unsplash.com/s/') || url.includes('google.com')) {
      return "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=800&h=400&fit=crop&auto=format";
    }
    return url;
  };

  // Check if user is organizer or admin
  const isOrganizerOrAdmin = user && raffle && (
    user.id === raffle.organizer_id || 
    (user as any)?.role === 'admin'
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-lg">Chargement...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !raffle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-96">
            <div className="text-center">
              <h1 className="text-2xl font-bold mb-4">Tombola introuvable</h1>
              <p className="text-gray-600 mb-8">{error || 'Cette tombola n\'existe pas ou n\'est plus disponible.'}</p>
              <Button asChild>
                <a href="/dashboard">Retour aux tombolas</a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const soldTickets = raffle.tickets?.length || 0;
  const progress = raffle.max_tickets ? (soldTickets / raffle.max_tickets) * 100 : 0;
  const userTicketCount = raffle.user_tickets?.length || 0;
  const maxPurchasable = Math.min(
    raffle.max_tickets_per_user - userTicketCount,
    raffle.max_tickets ? raffle.max_tickets - soldTickets : raffle.max_tickets_per_user - userTicketCount
  );

  const isRaffleEnded = new Date(raffle.end_date) <= new Date();
  const canPurchaseTickets = raffle.status === 'active' && !isRaffleEnded;
  const isCompleted = raffle.status === 'completed';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <div className="relative">
                <img
                  src={getImageUrl(raffle.image_url)}
                  alt={raffle.title}
                  className="w-full h-64 object-cover rounded-t-lg"
                  onError={(e) => {
                    e.currentTarget.src = "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=800&h=400&fit=crop&auto=format";
                  }}
                />
                <div className="absolute top-4 left-4 flex gap-2">
                  <Badge className={
                    raffle.status === 'active' ? 'bg-green-500' : 
                    raffle.status === 'completed' ? 'bg-blue-500' :
                    raffle.status === 'cancelled' ? 'bg-red-500' : 'bg-gray-500'
                  }>
                    {raffle.status === 'active' ? 'Active' : 
                     raffle.status === 'completed' ? 'Terminée' :
                     raffle.status === 'cancelled' ? 'Annulée' : 'Brouillon'}
                  </Badge>
                  {isRaffleEnded && raffle.status === 'active' && (
                    <Badge className="bg-orange-500">
                      <Clock className="w-3 h-3 mr-1" />
                      Terminée
                    </Badge>
                  )}
                  {isCompleted && raffle.winner_id && (
                    <Badge className="bg-yellow-500">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Gagnant désigné
                    </Badge>
                  )}
                </div>
              </div>
              <CardHeader>
                <CardTitle className="text-2xl">{raffle.title}</CardTitle>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center">
                    <User className="w-4 h-4 mr-1" />
                    {raffle.organizer?.full_name || 'Organisateur'}
                  </div>
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    Fin le {new Date(raffle.end_date).toLocaleDateString('fr-FR')}
                  </div>
                  {raffle.draw_date && (
                    <div className="flex items-center">
                      <Trophy className="w-4 h-4 mr-1" />
                      Tiré le {new Date(raffle.draw_date).toLocaleDateString('fr-FR')}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 whitespace-pre-wrap">{raffle.description}</p>
              </CardContent>
            </Card>

            {/* Prizes */}
            {raffle.prizes?.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Trophy className="w-5 h-5 mr-2" />
                    Prix à Gagner
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {raffle.prizes.map((prize, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg">
                        <h4 className="font-semibold text-lg">{prize.name}</h4>
                        {prize.description && (
                          <p className="text-gray-600 mt-1">{prize.description}</p>
                        )}
                        {prize.value && (
                          <p className="text-blue-600 font-medium mt-2">
                            Valeur: {prize.value.toLocaleString()} Ar
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Winner Selection - Only for organizers when raffle is ready */}
            {isOrganizerOrAdmin && raffle.status === 'active' && isRaffleEnded && soldTickets > 0 && !raffle.winner_id && (
              <WinnerSelection
                raffleId={raffle.id}
                raffleTitle={raffle.title}
                totalTickets={soldTickets}
                isOrganizer={!!isOrganizerOrAdmin}
                onWinnerSelected={fetchRaffleDetails}
              />
            )}

            {/* Participants - Only for organizers and admins */}
            {isOrganizerOrAdmin && (
              <RaffleParticipants
                raffleId={raffle.id}
                winnerId={raffle.winner_id}
                isOrganizerOrAdmin={!!isOrganizerOrAdmin}
              />
            )}

            {/* Detailed Statistics - Only for organizers and admins */}
            {isOrganizerOrAdmin && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BarChart3 className="w-5 h-5 mr-2" />
                    Statistiques Détaillées (Organisateur)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h4 className="font-semibold text-blue-900">Revenus Totaux</h4>
                      <p className="text-2xl font-bold text-blue-600">
                        {(soldTickets * raffle.ticket_price).toLocaleString()} Ar
                      </p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <h4 className="font-semibold text-green-900">Tickets Vendus</h4>
                      <p className="text-2xl font-bold text-green-600">
                        {soldTickets} / {raffle.max_tickets || '∞'}
                      </p>
                    </div>
                  </div>
                  {raffle.max_tickets && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Taux de remplissage</span>
                        <span>{progress.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full"
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Purchase Card */}
            {canPurchaseTickets && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Ticket className="w-5 h-5 mr-2" />
                    Acheter des Tickets
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-blue-600">
                      {raffle.ticket_price.toLocaleString()} Ar
                    </p>
                    <p className="text-sm text-gray-600">par ticket</p>
                  </div>

                  {user && maxPurchasable > 0 ? (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="ticketCount">Nombre de tickets</Label>
                        <Input
                          id="ticketCount"
                          type="number"
                          min="1"
                          max={maxPurchasable}
                          value={ticketCount}
                          onChange={(e) => setTicketCount(parseInt(e.target.value) || 1)}
                        />
                        <p className="text-xs text-gray-500">
                          Maximum: {maxPurchasable} ticket(s)
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Total:</span>
                          <span className="font-bold">
                            {(raffle.ticket_price * ticketCount).toLocaleString()} Ar
                          </span>
                        </div>
                      </div>

                      <Button
                        onClick={handlePurchaseTickets}
                        disabled={purchasing}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                      >
                        <CreditCard className="w-4 h-4 mr-2" />
                        {purchasing ? "Achat..." : "Acheter maintenant"}
                      </Button>
                    </>
                  ) : user && maxPurchasable === 0 ? (
                    <div className="text-center py-4">
                      <p className="text-gray-600">
                        Vous avez atteint la limite d'achat pour cette tombola.
                      </p>
                      <p className="text-sm text-gray-500">
                        Vos tickets: {userTicketCount}/{raffle.max_tickets_per_user}
                      </p>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-gray-600 mb-4">
                        Connectez-vous pour acheter des tickets
                      </p>
                      <div className="space-y-2">
                        <Button asChild variant="outline" className="w-full">
                          <a href="/login">Se connecter</a>
                        </Button>
                        <Button asChild className="w-full">
                          <a href="/register">S'inscrire</a>
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Raffle Status Information */}
            {(!canPurchaseTickets || isCompleted) && (
              <Card>
                <CardHeader>
                  <CardTitle>État de la Tombola</CardTitle>
                </CardHeader>
                <CardContent>
                  {isRaffleEnded && raffle.status === 'active' && (
                    <div className="text-center py-4">
                      <Clock className="w-12 h-12 text-orange-500 mx-auto mb-2" />
                      <p className="text-orange-600 font-medium">Tombola terminée</p>
                      <p className="text-sm text-gray-600">
                        Les achats de tickets ne sont plus possibles
                      </p>
                    </div>
                  )}
                  {isCompleted && (
                    <div className="text-center py-4">
                      <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
                      <p className="text-green-600 font-medium">Tombola terminée</p>
                      {raffle.winner_id && (
                        <p className="text-sm text-gray-600">
                          Le gagnant a été désigné
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Public Stats Card */}
            <Card>
              <CardHeader>
                <CardTitle>Informations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span>Tickets vendus:</span>
                  <span className="font-bold">
                    {soldTickets}{raffle.max_tickets && ` / ${raffle.max_tickets}`}
                  </span>
                </div>

                {raffle.max_tickets && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progression</span>
                      <span>{progress.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full"
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {user && userTicketCount > 0 && (
                  <div className="pt-2 border-t">
                    <div className="flex justify-between">
                      <span>Vos tickets:</span>
                      <span className="font-bold text-blue-600">{userTicketCount}</span>
                    </div>
                    <div className="mt-2">
                      <p className="text-xs text-gray-500">Numéros de vos tickets:</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {raffle.user_tickets?.map((ticket, index) => (
                          <span key={index} className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                            #{ticket.ticket_number}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RaffleDetails;
