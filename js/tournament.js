/**
 * Module for tournament participant management (16 trainers).
 */
const PokeTournament = (function() {
    let participants = [];
    const rounds = ["Round of 16", "Quarter-finals", "Semi-finals", "Grand Final"];

    /**
     * Generates 15 random opponents plus the player.
     */
    async function initTournament(playerProfile, playerTeam) {
        const player = {
            name: playerProfile.name,
            team: playerTeam,
            isPlayer: true,
            status: 'active'
        };

        const trainerNames = ["Blue", "Red", "Lance", "Cynthia", "Steven", "Iris", "Alder", "Diantha", "Leon", "Geeta", "Ash", "Gary", "Misty", "Brock", "Erika"];
        
        const trainerPromises = trainerNames.map(async (name) => {
            const teamIds = Array.from({length: 6}, () => Math.floor(Math.random() * 151) + 1);
            const team = await Promise.all(teamIds.map(id => PokemonAPI.fetchDetails(id)));
            return { name, team, isPlayer: false, status: 'active' };
        });

        const competitors = await Promise.all(trainerPromises);
        participants = [player, ...competitors].sort(() => 0.5 - Math.random());
        return participants;
    }

    function getBracket() {
        return participants;
    }

    function simulateNPCMatches(currentList) {
        // Simple simulation: first one in pair wins if both are NPCs and active
        for (let i = 0; i < currentList.length; i += 2) {
            const p1 = currentList[i];
            const p2 = currentList[i+1];
            if (!p2) continue;

            if (!p1.isPlayer && !p2.isPlayer && p1.status === 'active' && p2.status === 'active') {
                // Randomly choose a winner for realism
                if (Math.random() > 0.5) p2.status = 'defeated';
                else p1.status = 'defeated';
            }
        }
    }

    function getRoundName(count) {
        if (count > 8) return "Round of 16";
        if (count > 4) return "Quarter-finals";
        if (count > 2) return "Semi-finals";
        return "Grand Final";
    }

    return {
        initTournament,
        getBracket,
        simulateNPCMatches,
        getRoundName,
        rounds
    };
})();
