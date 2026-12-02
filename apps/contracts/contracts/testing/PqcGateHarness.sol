// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PqcGate} from "../pq/PqcGate.sol";
import {TextParts} from "../pq/TextParts.sol";

/// @title PqcGateHarness
/// @notice Exposes PqcGate and TextParts to tests; never deployed.
contract PqcGateHarness {
    function check(address signer, string calldata cosmosChainId, bytes calldata text, bytes calldata signature)
        external
        view
        returns (bytes32)
    {
        return PqcGate.check(signer, cosmosChainId, text, signature);
    }

    function pollVote(
        uint256 chainId,
        address polls,
        uint256 pollId,
        uint256 option,
        address voter,
        uint256 nonce,
        uint256 expiry
    ) external pure returns (string memory) {
        return string(TextParts.pollVote(chainId, polls, pollId, option, voter, nonce, expiry));
    }
}
