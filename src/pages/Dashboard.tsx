
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import TransactionHistory from "@/components/TransactionHistory";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { Ticket, Trophy, Users, Plus, Play, Pause, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DashboardStats {
  totalRaffles: number;
  activeRaffles: number;
  totalTickets: number;
  wonPrizes: number;
  totalSpent: number;
}

const Dashboard = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalRaffles: 0,
    activeRaffles: 0,
    totalTickets: 0,
    wonPrizes: 0,
    totalSpent: 0
  });
  const [recentRaffles, setRecentRaffles] = useState<any[]>([]);
  const [allRaffles, setAllRaffles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }

    if (user) {
      fetchDashboardData();
    }
  }, [user, authLoading, navigate]);

  const fetchDashboardData = async () => {
    if (!user) return;

    try {
      console.log('Fetching dashboard data for user:', user.id);

      // Fetch user's raffles
      const { data: userRaffles, error: rafflesError } = await supabase
        .from('raffles')
        .select('*')
        .eq('organizer_id', user.id);

      if (rafflesError) {
        console.error('Error fetching user raffles:', rafflesError);
      } else {
        console.log('User raffles found:', userRaffles);
      }

      // Fetch user's tickets
      const { data: userTickets, error: ticketsError } = await supabase
        .from('tickets')
        .select('*')
        .eq('user_id', user.id);

      if (ticketsError) {
        console.error('Error fetching tickets:', ticketsError);
      } else {
        console.log('User tickets found:', userTickets);
      }

      // Fetch user's transactions for spending calculation
      const { data: userTransactions, error: transactionsError } = await supabase
        .from('transactions')
        .select('amount, status')
        .eq('user_id', user.id)
        .eq('status', 'completed');

      if (transactionsError) {
        console.error('Error fetching transactions:', transactionsError);
      } else {
        console.log('User transactions found:', userTransactions);
      }

      // Fetch ALL raffles to see what exists
      const { data: allRafflesData, error: allRafflesError } = await supabase
        .from('raffles')
        .select(`
          *,
          organizer:profiles!organizer_id(full_name),
          prizes(*),
          tickets(count)
        `)
        .order('created_at', { ascending: false });

      if (allRafflesError) {
        console.error('Error fetching all raffles:', allRafflesError);
      } else {
        console.log('All raffles found:', allRafflesData);
        setAllRaffles(allRafflesData || []);
      }

      // Fetch recent active raffles
      const { data: activeRaffles, error: activeRafflesError } = await supabase
        .from('raffles')
        .select(`
          *,
          organizer:profiles!organizer_id(full_name),
          prizes(*),
          tickets(count)
        `)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(3);

      if (activeRafflesError) {
        console.error('Error fetching active raffles:', activeRafflesError);
      } else {
        console.log('Active raffles found:', activeRaffles);
      }

      // Calculate stats
      const totalRaffles = userRaffles?.length || 0;
      const activeRafflesCount = userRaffles?.filter(r => r.status === 'active').length || 0;
      const totalTickets = userTickets?.length || 0;
      const wonPrizes = userRaffles?.filter(r => r.winner_id === user.id).length || 0;
      const totalSpent = userTransactions?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;

      console.log('Dashboard stats:', {
        totalRaffles,
        activeRafflesCount,
        totalTickets,
        wonPrizes,
        totalSpent
      });

      setStats({
        totalRaffles,
        activeRaffles: activeRafflesCount,
        totalTickets,
        wonPrizes,
        totalSpent
      });

      setRecentRaffles(activeRaffles || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRaffleStatusChange = async (raffleId: string, newStatus: 'draft' | 'active' | 'completed' | 'cancelled') => {
    try {
      const { error } = await supabase
        .from('raffles')
        .update({ status: newStatus })
        .eq('id', raffleId);

      if (error) throw error;

      toast({
        title: "Statut mis à jour",
        description: `La tombola a été ${newStatus === 'active' ? 'activée' : 'mise en pause'}.`,
      });

      fetchDashboardData();
    } catch (error: any) {
      console.error('Error updating raffle status:', error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le statut de la tombola.",
        variant: "destructive",
      });
    }
  };

  // Function to get a reliable placeholder image
  const getImageUrl = (url: string | null | undefined) => {
    if (!url || url.includes('unsplash.com/s/') || url.includes('google.com')) {
      return "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=400&h=250&fit=crop&auto=format";
    }
    return url;
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <Header />
        <div className="container mx-auto px-4 py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Chargement...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will be redirected by useEffect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Tableau de bord</h1>
          <p className="text-gray-600">Bienvenue, {profile?.full_name || user.email}</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mes Tombolas</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalRaffles}</div>
              <p className="text-xs text-muted-foreground">
                {stats.activeRaffles} active{stats.activeRaffles !== 1 ? 's' : ''}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mes Tickets</CardTitle>
              <Ticket className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTickets}</div>
              <p className="text-xs text-muted-foreground">
                Tickets achetés
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Prix Gagnés</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.wonPrizes}</div>
              <p className="text-xs text-muted-foreground">
                Tombolas gagnées
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dépenses</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalSpent.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                Ariary dépensés
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Tombolas</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allRaffles.length}</div>
              <p className="text-xs text-muted-foreground">
                Dans la plateforme
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions and Recent Raffles */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Actions Rapides</CardTitle>
              <CardDescription>
                Gérez vos tombolas et tickets
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button asChild className="w-full">
                <Link to="/create-raffle">
                  <Plus className="mr-2 h-4 w-4" />
                  Créer une nouvelle tombola
                </Link>
              </Button>
              <Button variant="outline" asChild className="w-full">
                <Link to="/my-raffles">Gérer mes tombolas</Link>
              </Button>
              <Button variant="outline" asChild className="w-full">
                <Link to="/my-tickets">Voir mes tickets</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tombolas Actives</CardTitle>
              <CardDescription>
                Découvrez les dernières tombolas disponibles
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentRaffles.length > 0 ? (
                <div className="space-y-4">
                  {recentRaffles.map((raffle) => (
                    <div key={raffle.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <img
                          src={getImageUrl(raffle.image_url)}
                          alt={raffle.title}
                          className="w-12 h-12 object-cover rounded"
                          onError={(e) => {
                            e.currentTarget.src = "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=100&h=100&fit=crop&auto=format";
                          }}
                        />
                        <div>
                          <h4 className="font-medium">{raffle.title}</h4>
                          <p className="text-sm text-gray-500">
                            Par {raffle.organizer?.full_name || 'Organisateur'}
                          </p>
                          <p className="text-sm text-blue-600">
                            {raffle.ticket_price} MGA / ticket
                          </p>
                        </div>
                      </div>
                      <Button asChild size="sm">
                        <Link to={`/raffle/${raffle.id}`}>Voir</Link>
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">
                  Aucune tombola active pour le moment
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Transaction History */}
        <div className="mb-8">
          <TransactionHistory />
        </div>

        {/* My Raffles Management */}
        {allRaffles.some(r => r.organizer_id === user.id) && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Mes Tombolas</CardTitle>
              <CardDescription>
                Gérez vos tombolas créées
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {allRaffles
                  .filter(r => r.organizer_id === user.id)
                  .map((raffle) => (
                  <div key={raffle.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3 flex-1">
                      <img
                        src={getImageUrl(raffle.image_url)}
                        alt={raffle.title}
                        className="w-16 h-16 object-cover rounded"
                        onError={(e) => {
                          e.currentTarget.src = "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=100&h=100&fit=crop&auto=format";
                        }}
                      />
                      <div className="flex-1">
                        <h4 className="font-medium">{raffle.title}</h4>
                        <p className="text-sm text-gray-500">
                          Statut: <span className={`font-medium ${
                            raffle.status === 'active' ? 'text-green-600' : 
                            raffle.status === 'draft' ? 'text-orange-600' : 
                            raffle.status === 'completed' ? 'text-blue-600' : 'text-gray-600'
                          }`}>
                            {raffle.status === 'active' ? 'Active' : 
                             raffle.status === 'draft' ? 'Brouillon' : 
                             raffle.status === 'completed' ? 'Terminée' : raffle.status}
                          </span>
                        </p>
                        <p className="text-sm text-blue-600">
                          {raffle.ticket_price} MGA / ticket
                        </p>
                        <p className="text-xs text-gray-400">
                          {raffle.tickets?.length || 0} ticket(s) vendu(s)
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {raffle.status === 'draft' && (
                        <Button
                          size="sm"
                          onClick={() => handleRaffleStatusChange(raffle.id, 'active')}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Play className="w-4 h-4 mr-1" />
                          Activer
                        </Button>
                      )}
                      {raffle.status === 'active' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRaffleStatusChange(raffle.id, 'draft')}
                        >
                          <Pause className="w-4 h-4 mr-1" />
                          Pause
                        </Button>
                      )}
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/raffle/${raffle.id}`}>Voir</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* All Raffles for browsing */}
        <Card>
          <CardHeader>
            <CardTitle>Toutes les Tombolas</CardTitle>
            <CardDescription>
              Parcourez toutes les tombolas disponibles
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {allRaffles.map((raffle) => (
                <div key={raffle.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <img
                      src={getImageUrl(raffle.image_url)}
                      alt={raffle.title}
                      className="w-16 h-16 object-cover rounded"
                      onError={(e) => {
                        e.currentTarget.src = "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=100&h=100&fit=crop&auto=format";
                      }}
                    />
                    <div>
                      <h4 className="font-medium">{raffle.title}</h4>
                      <p className="text-sm text-gray-500">
                        Par {raffle.organizer?.full_name || 'Organisateur'} - Status: <span className={`font-medium ${
                          raffle.status === 'active' ? 'text-green-600' : 
                          raffle.status === 'draft' ? 'text-orange-600' : 
                          raffle.status === 'completed' ? 'text-blue-600' : 'text-gray-600'
                        }`}>
                          {raffle.status === 'active' ? 'Active' : 
                           raffle.status === 'draft' ? 'Brouillon' : 
                           raffle.status === 'completed' ? 'Terminée' : raffle.status}
                        </span>
                      </p>
                      <p className="text-sm text-blue-600">
                        {raffle.ticket_price} MGA / ticket
                      </p>
                      <p className="text-xs text-gray-400">
                        Créé le: {new Date(raffle.created_at).toLocaleDateString('fr-FR')} - 
                        {raffle.tickets?.length || 0} ticket(s) vendu(s)
                      </p>
                    </div>
                  </div>
                  <Button asChild size="sm">
                    <Link to={`/raffle/${raffle.id}`}>Voir</Link>
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
