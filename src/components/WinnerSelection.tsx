
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Users, Dice6 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface WinnerSelectionProps {
  raffleId: string;
  raffleTitle: string;
  totalTickets: number;
  isOrganizer: boolean;
  onWinnerSelected: () => void;
}

const WinnerSelection = ({ 
  raffleId, 
  raffleTitle, 
  totalTickets, 
  isOrganizer, 
  onWinnerSelected 
}: WinnerSelectionProps) => {
  const [isDrawing, setIsDrawing] = useState(false);
  const [winner, setWinner] = useState<any>(null);
  const { toast } = useToast();

  const drawWinner = async () => {
    if (!isOrganizer) return;
    
    setIsDrawing(true);
    try {
      // Get all tickets for this raffle
      const { data: tickets, error: ticketsError } = await supabase
        .from('tickets')
        .select(`
          id,
          ticket_number,
          user_id,
          user:profiles!user_id(full_name, email)
        `)
        .eq('raffle_id', raffleId);

      if (ticketsError) throw ticketsError;

      if (!tickets || tickets.length === 0) {
        toast({
          title: "Aucun ticket",
          description: "Aucun ticket n'a été vendu pour cette tombola.",
          variant: "destructive",
        });
        return;
      }

      // Select random winner
      const randomIndex = Math.floor(Math.random() * tickets.length);
      const winningTicket = tickets[randomIndex];

      // Update raffle with winner
      const { error: updateError } = await supabase
        .from('raffles')
        .update({
          winner_id: winningTicket.user_id,
          status: 'completed',
          draw_date: new Date().toISOString()
        })
        .eq('id', raffleId);

      if (updateError) throw updateError;

      setWinner({
        ...winningTicket,
        user: winningTicket.user
      });

      toast({
        title: "Gagnant sélectionné !",
        description: `${winningTicket.user?.full_name || winningTicket.user?.email} a gagné avec le ticket #${winningTicket.ticket_number}`,
      });

      onWinnerSelected();
    } catch (error: any) {
      console.error('Error drawing winner:', error);
      toast({
        title: "Erreur",
        description: "Impossible de sélectionner un gagnant.",
        variant: "destructive",
      });
    } finally {
      setIsDrawing(false);
    }
  };

  if (!isOrganizer) {
    return null;
  }

  return (
    <Card className="border-2 border-yellow-200 bg-yellow-50">
      <CardHeader>
        <CardTitle className="flex items-center text-yellow-800">
          <Trophy className="w-5 h-5 mr-2" />
          Tirage au Sort
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center text-sm text-gray-600">
            <Users className="w-4 h-4 mr-2" />
            {totalTickets} ticket(s) participant(s)
          </div>
          <Badge variant="outline" className="bg-yellow-100">
            Prêt pour le tirage
          </Badge>
        </div>

        {winner ? (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center mb-2">
              <Trophy className="w-5 h-5 text-yellow-500 mr-2" />
              <span className="font-semibold text-green-800">Gagnant sélectionné !</span>
            </div>
            <p className="text-green-700">
              <strong>{winner.user?.full_name || winner.user?.email}</strong>
            </p>
            <p className="text-sm text-green-600">
              Ticket gagnant: #{winner.ticket_number}
            </p>
          </div>
        ) : (
          <Button
            onClick={drawWinner}
            disabled={isDrawing || totalTickets === 0}
            className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
          >
            <Dice6 className="w-4 h-4 mr-2" />
            {isDrawing ? "Tirage en cours..." : "Effectuer le tirage"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default WinnerSelection;
