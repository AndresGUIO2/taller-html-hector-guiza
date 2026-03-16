/**
 * Module for DOM manipulation and advanced component rendering.
 */
const PokemonUI = (function() {
    const listContainer = document.getElementById('poke-list');
    const arenaContainer = document.getElementById('battle-arena');
    const teamSlots = document.getElementById('team-slots');
    const teamCount = document.getElementById('team-count');
    const startBtn = document.getElementById('start-tournament-btn');
    const profileModal = document.getElementById('profile-modal');

    /**
     * Renders the search/selection list.
     */
    function renderList(pokemons, onAddToTeam) {
        listContainer.innerHTML = '';
        if (!pokemons || pokemons.length === 0) {
            listContainer.innerHTML = '<p class="no-results">Search for a Pokémon to build your team.</p>';
            return;
        }
        pokemons.forEach(p => {
            const card = document.createElement('div');
            card.className = 'poke-card';
            card.innerHTML = `
                <img src="${p.sprites.other['official-artwork'].front_default}" alt="${p.name}">
                <h3>${p.name}</h3>
                <button class="btn-add-team" data-id="${p.id}">Add to Team</button>
            `;
            card.querySelector('.btn-add-team').addEventListener('click', () => onAddToTeam(p));
            listContainer.appendChild(card);
        });
    }

    /**
     * Updates the team sidebar.
     */
    function renderTeam(team, onRemove) {
        teamSlots.innerHTML = '';
        team.forEach((p, index) => {
            const slot = document.createElement('div');
            slot.className = 'team-slot';
            slot.innerHTML = `
                <img src="${p.sprites.front_default}" alt="${p.name}">
                <span>${p.name}</span>
                <button class="btn-remove" data-index="${index}">&times;</button>
            `;
            slot.querySelector('.btn-remove').addEventListener('click', () => onRemove(index));
            teamSlots.appendChild(slot);
        });
        teamCount.textContent = team.length;
        startBtn.disabled = team.length !== 6;
    }

    /**
     * Renders the turn-based battle arena.
     */
    function renderTurnBattle(playerPoke, opponentPoke, onMoveSelect) {
        arenaContainer.innerHTML = `
            <div class="battle-header">
                <h2>Tournament Match</h2>
            </div>
            <div class="battle-arena-main">
                <div class="fighter player">
                    <img src="${playerPoke.sprites.other['official-artwork'].front_default}" alt="${playerPoke.name}">
                    <div class="info">
                        <p class="name">${playerPoke.name}</p>
                        <div class="hp-container">
                            <div class="hp-bar"><div id="player-hp" class="hp-fill"></div></div>
                            <span id="player-hp-text" class="hp-values">---/---</span>
                        </div>
                    </div>
                </div>
                
                <div class="vs">VS</div>
                
                <div class="fighter opponent">
                    <img src="${opponentPoke.sprites.other['official-artwork'].front_default}" alt="${opponentPoke.name}">
                    <div class="info">
                        <p class="name">${opponentPoke.name}</p>
                        <div class="hp-container">
                            <div class="hp-bar"><div id="opponent-hp" class="hp-fill"></div></div>
                            <span id="opponent-hp-text" class="hp-values">---/---</span>
                        </div>
                    </div>
                </div>
            </div>
            <div id="battle-controls" class="battle-controls">
                <h3>Choose your Move</h3>
                <div class="moves-grid">
                    ${playerPoke.selectedMoves.map((m, i) => `
                        <button class="move-btn" data-index="${i}">
                            <strong>${m.name}</strong>
                            <span class="power">PWR: ${m.power || 40}</span>
                        </button>
                    `).join('')}
                </div>
            </div>
            <div id="battle-log" class="battle-log"></div>
        `;
        arenaContainer.classList.remove('hidden');
        document.getElementById('selection-screen').classList.add('hidden');
        document.getElementById('team-sidebar').classList.add('hidden');

        const moveButtons = arenaContainer.querySelectorAll('.move-btn');
        moveButtons.forEach(btn => {
            btn.addEventListener('click', () => onMoveSelect(btn.dataset.index));
        });
    }

    /**
     * Shows the tournament bracket.
     */
    function renderBracket(participants) {
        const screen = document.getElementById('tournament-screen');
        const view = document.getElementById('bracket-view');
        screen.classList.remove('hidden');
        document.getElementById('selection-screen').classList.add('hidden');
        
        // Split participants into groups (initial Rounds of 16 dummy visualization)
        // Note: For a real 16-bracket we'd need rounds logic, but here we just show them grouped.
        view.innerHTML = `
            <h2>Tournament Progress</h2>
            <div class="bracket-rounds">
                <div class="round">
                    <p>Champions</p>
                    ${participants.slice(0, 8).map(p => `
                        <div class="match-participant ${p.status}">
                            ${p.name}
                        </div>
                    `).join('')}
                </div>
                <div class="round">
                    <p>Contenders</p>
                    ${participants.slice(8).map(p => `
                        <div class="match-participant ${p.status}">
                            ${p.name}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    function toggleProfileModal(show) {
        profileModal.style.display = show ? 'flex' : 'none';
    }

    function updateHP(target, current, max) {
        const bar = document.getElementById(`${target}-hp`);
        const text = document.getElementById(`${target}-hp-text`);
        const percent = Math.max(0, (current / max) * 100);
        
        bar.style.width = `${percent}%`;
        text.textContent = `${current}/${max} HP`;

        if (percent > 50) bar.style.background = 'linear-gradient(90deg, #22c55e, #4ade80)';
        else if (percent > 20) bar.style.background = 'linear-gradient(90deg, #eab308, #fde047)';
        else bar.style.background = 'linear-gradient(90deg, #ef4444, #f87171)';
    }

    function addLog(msg) {
        const log = document.getElementById('battle-log');
        const p = document.createElement('p');
        p.textContent = msg;
        log.prepend(p);
    }

    /**
     * Shows a message for loading or errors.
     */
    function showMessage(msg, isError = false) {
        listContainer.innerHTML = `
            <div class="message-container ${isError ? 'error' : 'loading'}" style="text-align:center; padding: 2rem;">
                <p style="font-size: 1.2rem; color: ${isError ? '#ef4444' : '#3b82f6'}">${msg}</p>
            </div>
        `;
    }

    /**
     * Renders player profile on the top bar.
     */
    function renderProfile(profile) {
        if (!profile) return;
        const profileBar = document.getElementById('player-profile-bar');
        profileBar.innerHTML = `
            <img src="${profile.avatar}" alt="Avatar">
            <span>${profile.name}</span>
        `;
    }

    /**
     * Updates pagination controls.
     */
    function renderPagination(offset, limit, total, onPageChange) {
        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');
        const jumpInput = document.getElementById('jump-input');
        const totalPagesSpan = document.getElementById('total-pages');
        const paginationBar = document.getElementById('pagination-controls');

        const currentPage = Math.floor(offset / limit) + 1;
        const totalPages = Math.ceil(total / limit);

        jumpInput.value = currentPage;
        totalPagesSpan.textContent = `/ ${totalPages}`;

        prevBtn.disabled = offset === 0;
        nextBtn.disabled = offset + limit >= total;

        const newPrev = prevBtn.cloneNode(true);
        const newNext = nextBtn.cloneNode(true);
        const newJump = jumpInput.cloneNode(true);
        
        prevBtn.parentNode.replaceChild(newPrev, prevBtn);
        nextBtn.parentNode.replaceChild(newNext, nextBtn);
        jumpInput.parentNode.replaceChild(newJump, jumpInput);

        newPrev.addEventListener('click', () => onPageChange(offset - limit));
        newNext.addEventListener('click', () => onPageChange(offset + limit));
        
        const handleJump = () => {
            let targetPage = parseInt(newJump.value);
            if (isNaN(targetPage) || targetPage < 1) targetPage = 1;
            if (targetPage > totalPages) targetPage = totalPages;
            onPageChange((targetPage - 1) * limit);
        };

        newJump.addEventListener('change', handleJump);
        newJump.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleJump();
        });
        
        paginationBar.style.display = total <= limit ? 'none' : 'flex';
    }

    return {
        renderList,
        renderTeam,
        renderTurnBattle,
        renderBracket,
        toggleProfileModal,
        updateHP,
        addLog,
        renderPagination,
        showMessage,
        renderProfile
    };
})();
