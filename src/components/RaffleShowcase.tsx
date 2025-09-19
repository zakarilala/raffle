
import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarDays, Users, MapPin, Ticket } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";

interface Raffle {
  id: string;
  title: string;
  description: string;
  image_url: string;
  ticket_price: number;
  max_tickets: number;
  end_date: string;
  status: string;
  organizer: {
    full_name: string;
  } | null;
  prizes: {
    name: string;
  }[];
  ticket_count: number;
}

const RaffleShowcase = () => {
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchActiveRaffles();
  }, []);

  const fetchActiveRaffles = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('raffles')
        .select(`
          id,
          title,
          description,
          image_url,
          ticket_price,
          max_tickets,
          end_date,
          status,
          organizer:profiles!organizer_id (
            full_name
          ),
          prizes (
            name
          ),
          tickets (count)
        `)
        .eq('status', 'active')
        .limit(6);

      if (error) {
        console.error('Error fetching raffles:', error);
        setError('Failed to load raffles');
        return;
      }

      const processedRaffles = data?.map(raffle => ({
        ...raffle,
        ticket_count: raffle.tickets?.length || 0
      })) || [];

      setRaffles(processedRaffles);
    } catch (error) {
      console.error('Error fetching raffles:', error);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Function to get a reliable placeholder image
  const getImageUrl = (url: string | null | undefined) => {
    if (!url || url.includes('unsplash.com/s/') || url.includes('google.com')) {
      return "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=400&h=250&fit=crop&auto=format";
    }
    return url;
  };

  if (loading) {
    return (
      <section id="raffles" className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-lg">Chargement des tombolas...</p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="raffles" className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <p className="text-red-600 text-lg">Erreur lors du chargement des tombolas</p>
            <Button onClick={fetchActiveRaffles} className="mt-4" variant="outline">
              Réessayer
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="raffles" className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <Badge className="mb-4 bg-gradient-to-r from-green-100 to-blue-100 text-green-700 border-0">
            Tombolas Actives
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Découvrez les tombolas en cours
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Participez aux tombolas solidaires et tentez de gagner des prix exceptionnels 
            tout en soutenant de bonnes causes à Madagascar.
          </p>
        </div>

        {raffles.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">Aucune tombola active pour le moment.</p>
            <p className="text-gray-500">Revenez bientôt pour découvrir de nouvelles tombolas !</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {raffles.map((raffle) => {
              const progress = raffle.max_tickets 
                ? (raffle.ticket_count / raffle.max_tickets) * 100 
                : 0;
              const isEndingSoon = new Date(raffle.end_date) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

              return (
                <Card key={raffle.id} className="group hover:shadow-2xl transition-all duration-300 overflow-hidden border-0 bg-white">
                  <div className="relative overflow-hidden">
                    <img 
                      src={getImageUrl(raffle.image_url)} 
                      alt={raffle.title}
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.src = "https://images.unsplash.com/photo-1649972904349-6e44c42644a7?w=400&h=250&fit=crop&auto=format";
                      }}
                    />
                    <div className="absolute top-4 left-4">
                      <Badge className="bg-white/90 text-gray-800 border-0">
                        Active
                      </Badge>
                    </div>
                    {isEndingSoon && (
                      <div className="absolute top-4 right-4">
                        <Badge className="bg-red-500 text-white border-0">
                          Bientôt fini
                        </Badge>
                      </div>
                    )}
                    {!isEndingSoon && raffle.max_tickets && (
                      <div className="absolute top-4 right-4">
                        <Badge className="bg-green-500 text-white border-0">
                          {progress.toFixed(0)}% complet
                        </Badge>
                      </div>
                    )}
                  </div>

                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg group-hover:text-blue-600 transition-colors line-clamp-2">
                      {raffle.title}
                    </CardTitle>
                    <CardDescription className="text-gray-600 line-clamp-2">
                      {raffle.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center text-sm text-gray-600">
                        <Users className="w-4 h-4 mr-2 text-green-500" />
                        Organisé par {raffle.organizer?.full_name || 'Organisateur'}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <CalendarDays className="w-4 h-4 mr-2 text-purple-500" />
                        Fin le {new Date(raffle.end_date).toLocaleDateString('fr-FR')}
                      </div>
                      {raffle.max_tickets && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Ticket className="w-4 h-4 mr-2 text-blue-500" />
                          {raffle.ticket_count} / {raffle.max_tickets} tickets vendus
                        </div>
                      )}
                    </div>

                    {raffle.max_tickets && (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Progression</span>
                          <span className="text-sm font-semibold text-gray-900">{progress.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(progress, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="text-sm text-gray-600">Prix à gagner</p>
                          <p className="font-semibold text-gray-900">
                            {raffle.prizes?.[0]?.name || 'Prix à définir'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Ticket</p>
                          <p className="font-bold text-blue-600">{raffle.ticket_price.toLocaleString()} Ar</p>
                        </div>
                      </div>
                      
                      <Link to={`/raffle/${raffle.id}`}>
                        <Button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                          <Ticket className="w-4 h-4 mr-2" />
                          Voir la tombola
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <div className="text-center mt-12">
          <Link to="/dashboard">
            <Button variant="outline" size="lg" className="border-2">
              Voir toutes les tombolas
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default RaffleShowcase;
