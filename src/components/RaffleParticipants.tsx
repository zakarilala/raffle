
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Ticket, Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Participant {
  user_id: string;
  user: {
    full_name: string;
    email: string;
  };
  ticket_count: number;
  tickets: {
    ticket_number: number;
  }[];
}

interface RaffleParticipantsProps {
  raffleId: string;
  winnerId?: string;
  isOrganizerOrAdmin: boolean;
}

const RaffleParticipants = ({ raffleId, winnerId, isOrganizerOrAdmin }: RaffleParticipantsProps) => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOrganizerOrAdmin) {
      fetchParticipants();
    }
  }, [raffleId, isOrganizerOrAdmin]);

  const fetchParticipants = async () => {
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          user_id,
          ticket_number,
          user:profiles!user_id(full_name, email)
        `)
        .eq('raffle_id', raffleId);

      if (error) throw error;

      // Group tickets by user
      const participantMap = new Map();
      data?.forEach((ticket) => {
        const userId = ticket.user_id;
        if (!participantMap.has(userId)) {
          participantMap.set(userId, {
            user_id: userId,
            user: ticket.user,
            ticket_count: 0,
            tickets: []
          });
        }
        const participant = participantMap.get(userId);
        participant.ticket_count++;
        participant.tickets.push({ ticket_number: ticket.ticket_number });
      });

      const participantsList = Array.from(participantMap.values())
        .sort((a, b) => b.ticket_count - a.ticket_count);

      setParticipants(participantsList);
    } catch (error) {
      console.error('Error fetching participants:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOrganizerOrAdmin) {
    return null;
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="w-5 h-5 mr-2" />
            Participants
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-gray-500">Chargement...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Users className="w-5 h-5 mr-2" />
          Participants ({participants.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {participants.length === 0 ? (
          <p className="text-center text-gray-500 py-8">
            Aucun participant pour le moment
          </p>
        ) : (
          <div className="space-y-3">
            {participants.map((participant) => (
              <div key={participant.user_id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  {winnerId === participant.user_id && (
                    <Crown className="w-5 h-5 text-yellow-500" />
                  )}
                  <div>
                    <h4 className="font-medium">
                      {participant.user?.full_name || participant.user?.email}
                    </h4>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {participant.tickets.slice(0, 5).map((ticket, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          #{ticket.ticket_number}
                        </Badge>
                      ))}
                      {participant.tickets.length > 5 && (
                        <Badge variant="outline" className="text-xs">
                          +{participant.tickets.length - 5} autres
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center text-sm text-gray-600">
                    <Ticket className="w-4 h-4 mr-1" />
                    {participant.ticket_count} ticket(s)
                  </div>
                  {winnerId === participant.user_id && (
                    <Badge className="bg-yellow-100 text-yellow-800 mt-1">
                      Gagnant
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RaffleParticipants;
