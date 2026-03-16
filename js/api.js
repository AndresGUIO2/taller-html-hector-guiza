/**
 * Module for interacting with the PokéAPI.
 * Uses an IIFE to encapsulate logic and avoid global scope pollution.
 */
const PokemonAPI = (function() {
    const BASE_URL = 'https://pokeapi.co/api/v2';

    /**
     * Fetches a list of Pokémon.
     * @param {number} limit - Number of items to fetch.
     * @param {number} offset - Starting point.
     * @returns {Promise<Object>} List data.
     */
    async function fetchList(limit = 20, offset = 0) {
        try {
            const response = await fetch(`${BASE_URL}/pokemon?limit=${limit}&offset=${offset}`);
            if (!response.ok) throw new Error('Error fetching Pokémon list');
            return await response.json();
        } catch (error) {
            console.error('API (fetchList) Error:', error);
            throw error;
        }
    }

    /**
     * Fetches details for a specific Pokémon.
     */
    async function fetchDetails(nameOrId) {
        if (!nameOrId) return null;
        try {
            const response = await fetch(`${BASE_URL}/pokemon/${nameOrId.toString().toLowerCase()}`);
            if (!response.ok) throw new Error(`Pokémon "${nameOrId}" not found`);
            return await response.json();
        } catch (error) {
            console.error(`API (fetchDetails) Error:`, error);
            throw error;
        }
    }

    /**
     * Fetches and assigns 4 random detailed moves to a Pokémon.
     */
    async function fetchMovesForPokemon(pokemon) {
        if (!pokemon.moves || pokemon.moves.length === 0) return pokemon;
        
        try {
            const randomMoves = pokemon.moves.sort(() => 0.5 - Math.random()).slice(0, 4);
            pokemon.selectedMoves = await Promise.all(
                randomMoves.map(m => fetchMove(m.move.url))
            );
            return pokemon;
        } catch (error) {
            console.error('Error fetching moves:', error);
            pokemon.selectedMoves = [{ name: 'Tackle', power: 40 }];
            return pokemon;
        }
    }

    /**
     * Fetches details for a specific move.
     */
    async function fetchMove(url) {
        try {
            const response = await fetch(url);
            const data = await response.json();
            // Default power for damaging moves that lack it in PokéAPI
            if (!data.power && data.damage_class?.name !== 'status') {
                data.power = 40;
            }
            return data;
        } catch {
            return { name: 'Pound', power: 40, type: { name: 'normal' }, damage_class: { name: 'physical' } };
        }
    }

    /**
     * Attempts to load the player profile from a local file.
     */
    async function fetchProfile() {
        try {
            const response = await fetch('data/player.json');
            if (!response.ok) return null;
            return await response.json();
        } catch (error) {
            return null; // File missing or blocked by gitignore
        }
    }

    return {
        fetchList,
        fetchDetails,
        fetchMovesForPokemon,
        fetchMove,
        fetchProfile
    };
})();
