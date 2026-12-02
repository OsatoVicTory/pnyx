# AI usage

Pnyx has no AI inside the product: every rule is plain code, and every signature check runs in the contract.

AI coding assistants helped build it:

- drafting the contracts, the tests and the web app from a written specification;
- reading the QoreChain kits' published packages and documentation to find the exact message types, endpoints and precompile interfaces;
- writing the test doubles and the break checks (each security check was removed in turn to confirm a test fails without it).

Every fact the code relies on was checked by running it (tests, testnet transactions, REST calls) or by reading the pinned package or document. The testnet deployment, the poll votes and the precompile answers in the README come from real runs.

The interface was designed with a reference. The owner chose a design (found on Mobbin, One Page Love or Dribbble) as a mood board, and an AI coding session then built the interface from the project's own UI research in that style: the layout, the components, the key visuals (rule rows for each proposal's turnout and decision, and the vote receipt) and the tests. Contract logic, signing and the refusal messages were not changed by that session.
