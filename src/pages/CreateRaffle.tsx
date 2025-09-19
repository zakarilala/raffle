
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { Navigate } from "react-router-dom";

const CreateRaffle = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    ticketPrice: "",
    maxTickets: "",
    maxTicketsPerUser: "10",
    endDate: "",
    imageUrl: "",
    prizeName: "",
    prizeDescription: "",
    prizeValue: ""
  });

  if (authLoading) {
    return <div>Chargement...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create the raffle
      const { data: raffle, error: raffleError } = await supabase
        .from('raffles')
        .insert({
          title: formData.title,
          description: formData.description,
          ticket_price: parseFloat(formData.ticketPrice),
          max_tickets: formData.maxTickets ? parseInt(formData.maxTickets) : null,
          max_tickets_per_user: parseInt(formData.maxTicketsPerUser),
          end_date: formData.endDate,
          image_url: formData.imageUrl || null,
          organizer_id: user.id,
          status: 'draft'
        })
        .select()
        .single();

      if (raffleError) throw raffleError;

      // Create the prize
      if (formData.prizeName) {
        const { error: prizeError } = await supabase
          .from('prizes')
          .insert({
            raffle_id: raffle.id,
            name: formData.prizeName,
            description: formData.prizeDescription || null,
            value: formData.prizeValue ? parseFloat(formData.prizeValue) : null,
            position: 1
          });

        if (prizeError) throw prizeError;
      }

      toast({
        title: "Tombola créée",
        description: "Votre tombola a été créée avec succès !",
      });

      navigate("/my-raffles");
    } catch (error: any) {
      console.error('Error creating raffle:', error);
      toast({
        title: "Erreur",
        description: error.message || "Une erreur est survenue lors de la création.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Créer une Tombola
            </h1>
            <p className="text-gray-600">
              Configurez votre tombola et commencez à vendre des tickets.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informations de la Tombola</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Titre de la tombola *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="Ex: Tombola Solidaire Antananarivo"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="Décrivez votre tombola et son objectif..."
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="imageUrl">URL de l'image (optionnel)</Label>
                  <Input
                    id="imageUrl"
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => handleInputChange('imageUrl', e.target.value)}
                    placeholder="https://exemple.com/image.jpg"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ticketPrice">Prix du ticket (MGA) *</Label>
                    <Input
                      id="ticketPrice"
                      type="number"
                      value={formData.ticketPrice}
                      onChange={(e) => handleInputChange('ticketPrice', e.target.value)}
                      placeholder="2000"
                      required
                      min="100"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="endDate">Date de fin *</Label>
                    <Input
                      id="endDate"
                      type="datetime-local"
                      value={formData.endDate}
                      onChange={(e) => handleInputChange('endDate', e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maxTickets">Nombre max de tickets (optionnel)</Label>
                    <Input
                      id="maxTickets"
                      type="number"
                      value={formData.maxTickets}
                      onChange={(e) => handleInputChange('maxTickets', e.target.value)}
                      placeholder="1000"
                      min="1"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="maxTicketsPerUser">Max tickets par utilisateur</Label>
                    <Input
                      id="maxTicketsPerUser"
                      type="number"
                      value={formData.maxTicketsPerUser}
                      onChange={(e) => handleInputChange('maxTicketsPerUser', e.target.value)}
                      placeholder="10"
                      required
                      min="1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Prix à Gagner</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="prizeName">Nom du prix *</Label>
                  <Input
                    id="prizeName"
                    value={formData.prizeName}
                    onChange={(e) => handleInputChange('prizeName', e.target.value)}
                    placeholder="Ex: Smartphone Samsung Galaxy"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prizeDescription">Description du prix</Label>
                  <Textarea
                    id="prizeDescription"
                    value={formData.prizeDescription}
                    onChange={(e) => handleInputChange('prizeDescription', e.target.value)}
                    placeholder="Décrivez le prix en détail..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prizeValue">Valeur du prix (MGA)</Label>
                  <Input
                    id="prizeValue"
                    type="number"
                    value={formData.prizeValue}
                    onChange={(e) => handleInputChange('prizeValue', e.target.value)}
                    placeholder="500000"
                    min="0"
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/dashboard")}
                className="flex-1"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                {loading ? "Création..." : "Créer la Tombola"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateRaffle;
