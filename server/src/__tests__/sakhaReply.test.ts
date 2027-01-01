import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReply } from '../utils/sakhaReply';

void test('parseReply turns the navigation tag into a card and drops bold marks', () => {
    assert.deepEqual(parseReply('Stop in **Kolhapur**.\n\n[NAVIGATE: Pune | Goa]'), {
        text: 'Stop in Kolhapur.',
        navigationIntent: { origin: 'Pune', destination: 'Goa' },
    });
});

void test('a reply that is only a tag still has words to show', () => {
    assert.equal(parseReply('[NAVIGATE: Pune | Goa]').text, 'Here’s your route from Pune to Goa.');
});

void test('a reply without a tag has no card', () => {
    assert.deepEqual(parseReply('Carry water.'), { text: 'Carry water.', navigationIntent: null });
});
