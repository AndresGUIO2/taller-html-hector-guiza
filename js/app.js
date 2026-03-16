/**
 * Main orchestrator for PokéTournament.
 */
document.addEventListener('DOMContentLoaded', () => {
    let playerTeam = [];
    let playerProfile = null;
    let tournamentParticipants = [];
    let currentOpponent = null;
    let battleState = null;
    let currentOffset = 0;
    const itemsPerPage = 12;

    // DOM Elements
    const searchInput = document.getElementById('poke-search');
    const searchBtn = document.getElementById('search-btn');
    const startTournamentBtn = document.getElementById('start-tournament-btn');
    const saveProfileBtn = document.getElementById('save-profile-btn');

    /**
     * Initialization logic.
     */
    async function init() {
        const storedProfile = localStorage.getItem('pokeProfile');
        if (storedProfile) {
            playerProfile = JSON.parse(storedProfile);
            PokemonUI.toggleProfileModal(false);
            PokemonUI.renderProfile(playerProfile);
            loadPage(0);
        } else {
            PokemonUI.toggleProfileModal(true);
        }
    }

    /**
     * Page loading logic.
     */
    async function loadPage(offset) {
        currentOffset = offset;
        PokemonUI.showMessage("Connecting to PC...");
        try {
            const listData = await PokemonAPI.fetchList(itemsPerPage, offset);
            const details = await Promise.all(listData.results.map(p => PokemonAPI.fetchDetails(p.name)));
            PokemonUI.renderList(details, addToTeam);
            PokemonUI.renderPagination(offset, itemsPerPage, listData.count, loadPage);
        } catch (error) {
            PokemonUI.showMessage('Error loading Pokédex', true);
        }
    }

    /**
     * Team management logic.
     */
    function addToTeam(pokemon) {
        if (playerTeam.length < 6) {
            playerTeam.push(pokemon);
            PokemonUI.renderTeam(playerTeam, removeFromTeam);
        } else {
            alert('Your team is full! (Max 6)');
        }
    }

    function removeFromTeam(index) {
        playerTeam.splice(index, 1);
        PokemonUI.renderTeam(playerTeam, removeFromTeam);
    }

    /**
     * Profile management logic.
     */
    saveProfileBtn.addEventListener('click', () => {
        const name = document.getElementById('trainer-name-input').value.trim();
        if (name) {
            playerProfile = { name, avatar: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png' };
            localStorage.setItem('pokeProfile', JSON.stringify(playerProfile));
            PokemonUI.toggleProfileModal(false);
            init();
        }
    });

    /**
     * Tournament management logic.
     */
    startTournamentBtn.addEventListener('click', async () => {
        PokemonUI.showMessage('Preparing the Tournament...');
        tournamentParticipants = await PokeTournament.initTournament(playerProfile, playerTeam);
        PokemonUI.renderBracket(tournamentParticipants);
        
        startNextMatch();
    });

    function startNextMatch() {
        // Find next active opponent
        currentOpponent = tournamentParticipants.find(p => !p.isPlayer && p.status === 'active');
        
        if (!currentOpponent) {
            alert('CONGRATULATIONS! YOU ARE THE CHAMPION!');
            return;
        }

        startBattle(playerTeam[0], currentOpponent.team[0]);
    }

    /**
     * Turn-based battle engine.
     */
    async function startBattle(p1, p2) {
        PokemonUI.showMessage('Loading match data...');
        try {
            // Lazy load moves only when starting a battle
            const p1WithMoves = await PokemonAPI.fetchMovesForPokemon(p1);
            const p2WithMoves = await PokemonAPI.fetchMovesForPokemon(p2);

            battleState = {
                player: { poke: p1WithMoves, hp: p1.stats[0].base_stat * 2, maxHp: p1.stats[0].base_stat * 2 },
                opponent: { poke: p2WithMoves, hp: p2.stats[0].base_stat * 2, maxHp: p2.stats[0].base_stat * 2 },
                turn: 'player'
            };

            PokemonUI.renderTurnBattle(p1WithMoves, p2WithMoves, executeTurn);
            PokemonUI.updateHP('player', battleState.player.hp, battleState.player.maxHp);
            PokemonUI.updateHP('opponent', battleState.opponent.hp, battleState.opponent.maxHp);
            PokemonUI.addLog(`Match started: ${p1.name} vs ${p2.name}`);
        } catch (error) {
            console.error('Error starting battle:', error);
            alert('Failed to start match.');
        }
    }

    async function executeTurn(moveIndex) {
        if (battleState.turn !== 'player') return;

        // Player Turn
        const move = battleState.player.poke.selectedMoves[moveIndex];
        const damage = Math.floor((move.power || 40) / 5);
        battleState.opponent.hp -= damage;
        PokemonUI.updateHP('opponent', battleState.opponent.hp, battleState.opponent.maxHp);
        PokemonUI.addLog(`${battleState.player.poke.name} used ${move.name} and dealt ${damage} damage.`);

        if (battleState.opponent.hp <= 0) {
            PokemonUI.addLog(`${battleState.opponent.poke.name} has fainted!`);
            handleVictory();
            return;
        }

        // Opponent Turn
        battleState.turn = 'opponent';
        setTimeout(() => {
            const opponentMove = battleState.opponent.poke.selectedMoves[Math.floor(Math.random() * 4)];
            const opponentDamage = Math.floor((opponentMove.power || 40) / 5);
            battleState.player.hp -= opponentDamage;
            PokemonUI.updateHP('player', battleState.player.hp, battleState.player.maxHp);
            PokemonUI.addLog(`${battleState.opponent.poke.name} used ${opponentMove.name} and dealt ${opponentDamage} damage.`);
            
            if (battleState.player.hp <= 0) {
                alert('Match lost! Better luck next time.');
                location.reload();
            } else {
                battleState.turn = 'player';
            }
        }, 1500);
    }

    function handleVictory() {
        currentOpponent.status = 'defeated';
        alert('Match won! Advancing in the tournament.');
        PokemonUI.renderBracket(tournamentParticipants);
        document.getElementById('battle-arena').classList.add('hidden');
        document.getElementById('tournament-screen').classList.remove('hidden');
    }

    /**
     * Search functionality.
     */
    searchBtn.addEventListener('click', async () => {
        const query = searchInput.value.trim().toLowerCase();
        if (query) {
            const p = await PokemonAPI.fetchDetails(query);
            PokemonUI.renderList([p], addToTeam);
            PokemonUI.renderPagination(0, itemsPerPage, 1, loadPage);
        } else {
            loadPage(0);
        }
    });

    init();
});
