(function () {
    'use strict';

    const STORAGE_KEY = 'cashflow_events';

    // DOM Elements (initialized in init)
    let form, amountInput, dateInput, typeSelect, timeline, emptyMessage;
    let simAmountInput, simDateInput, simButton, clearDataButton;

    // Simulation state (not persisted)
    let simulatedEvent = null;

    // Initialize
    function init() {
        // Get DOM elements
        form = document.getElementById('event-form');
        amountInput = document.getElementById('amount');
        dateInput = document.getElementById('date');
        typeSelect = document.getElementById('type');
        timeline = document.getElementById('timeline');
        emptyMessage = document.getElementById('empty-message');
        simAmountInput = document.getElementById('sim-amount');
        simDateInput = document.getElementById('sim-date');
        simButton = document.getElementById('sim-button');
        clearDataButton = document.getElementById('clear-data');

        setDefaultDate();
        loadAndRenderEvents();
        form.addEventListener('submit', handleFormSubmit);
        simButton.addEventListener('click', handleSimulate);
        clearDataButton.addEventListener('click', handleClearData);
    }

    // Set today's date as default
    function setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
        simDateInput.value = today;
    }

    // Load events from localStorage
    function getEvents() {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    }

    // Save events to localStorage
    function saveEvents(events) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    }

    // Handle form submission
    function handleFormSubmit(e) {
        e.preventDefault();

        const amount = parseFloat(amountInput.value);
        const date = dateInput.value;
        const type = typeSelect.value;

        if (!amount || !date || !type) {
            return;
        }

        const newEvent = {
            id: Date.now(),
            amount: amount,
            date: date,
            type: type
        };

        const events = getEvents();
        events.push(newEvent);
        saveEvents(events);

        // Reset form and clear simulation
        amountInput.value = '';
        setDefaultDate();
        typeSelect.value = 'income';
        clearSimulation();

        loadAndRenderEvents();
    }

    // Handle simulation
    function handleSimulate() {
        const amount = parseFloat(simAmountInput.value);
        const date = simDateInput.value;

        if (!amount || !date) {
            return;
        }

        simulatedEvent = {
            id: 'simulated',
            amount: amount,
            date: date,
            type: 'expense',
            isSimulated: true
        };

        loadAndRenderEvents();
    }

    // Clear simulation
    function clearSimulation() {
        simulatedEvent = null;
        simAmountInput.value = '';
        setDefaultDate();
    }

    // Handle clear all data
    function handleClearData() {
        if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
            localStorage.removeItem(STORAGE_KEY);
            clearSimulation();
            loadAndRenderEvents();
        }
    }

    // Sort events by date (oldest first)
    function sortEventsByDate(events) {
        return events.sort((a, b) => new Date(a.date) - new Date(b.date));
    }

    // Calculate running balances
    function calculateBalances(events) {
        let balance = 0;
        return events.map(event => {
            if (event.type === 'income') {
                balance += event.amount;
            } else {
                balance -= event.amount;
            }
            return {
                ...event,
                balance: balance
            };
        });
    }

    // Format currency
    function formatCurrency(amount) {
        return amount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    // Format date for display
    function formatDate(dateString) {
        const date = new Date(dateString + 'T00:00:00');
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    // Render events to timeline
    function loadAndRenderEvents() {
        let events = getEvents();

        // Include simulated event if exists (but don't save it)
        if (simulatedEvent) {
            events = [...events, simulatedEvent];
        }

        const sortedEvents = sortEventsByDate(events);
        const eventsWithBalances = calculateBalances(sortedEvents);

        // Clear timeline
        timeline.innerHTML = '';

        if (eventsWithBalances.length === 0) {
            timeline.appendChild(emptyMessage.cloneNode(true));
            return;
        }

        eventsWithBalances.forEach(event => {
            const eventItem = document.createElement('div');
            const isDangerZone = event.balance < 5000;
            const isSimulated = event.isSimulated === true;

            let className = 'event-item';
            if (isSimulated) className += ' simulated';
            if (isDangerZone) className += ' danger-zone';
            eventItem.className = className;

            const sign = event.type === 'income' ? '+' : '-';
            const balanceSign = event.balance >= 0 ? '' : '-';
            const balanceValue = Math.abs(event.balance);
            const dangerWarning = isDangerZone ? '<span class="danger-warning">⚠ Low balance risk here</span>' : '';
            const simulatedLabel = isSimulated ? '<span class="simulated-label">Simulated</span>' : '';

            eventItem.innerHTML = `
                <div class="event-left">
                    <span class="event-date">${formatDate(event.date)}</span>
                    <span class="event-type ${event.type}">${event.type}</span>
                    ${simulatedLabel}
                </div>
                <div class="event-right">
                    <span class="event-amount ${event.type}">${sign}${formatCurrency(event.amount)}</span>
                    <span class="event-balance">Balance: ${balanceSign}${formatCurrency(balanceValue)}</span>
                    ${dangerWarning}
                </div>
            `;

            timeline.appendChild(eventItem);
        });
    }

    // Initialize app when DOM is ready
    document.addEventListener('DOMContentLoaded', init);
})();
