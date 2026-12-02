// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title TextParts
/// @notice Builds the exact texts voters sign: lowercase hex addresses,
///         decimal numbers, fields joined with "|".
library TextParts {
    bytes16 private constant HEX = "0123456789abcdef";

    /// @notice `0x` followed by 40 lowercase hex digits.
    function hexAddress(address account) internal pure returns (bytes memory out) {
        out = new bytes(42);
        out[0] = "0";
        out[1] = "x";
        uint160 value = uint160(account);
        for (uint256 i = 41; i > 1; i--) {
            out[i] = HEX[value & 0xf];
            value >>= 4;
        }
    }

    /// @notice The number in base 10, without leading zeros.
    function decimal(uint256 value) internal pure returns (bytes memory out) {
        if (value == 0) return "0";
        uint256 digits;
        for (uint256 v = value; v != 0; v /= 10) digits++;
        out = new bytes(digits);
        for (uint256 i = digits; i > 0; i--) {
            out[i - 1] = bytes1(uint8(48 + (value % 10)));
            value /= 10;
        }
    }

    /// @notice `pnyx-v1|poll|<chainId>|<polls>|<pollId>|<option>|<voter>|<nonce>|<expiry>`.
    function pollVote(
        uint256 chainId,
        address polls,
        uint256 pollId,
        uint256 option,
        address voter,
        uint256 nonce,
        uint256 expiry
    ) internal pure returns (bytes memory) {
        return bytes.concat(
            "pnyx-v1|poll|",
            decimal(chainId),
            "|",
            hexAddress(polls),
            "|",
            decimal(pollId),
            "|",
            decimal(option),
            "|",
            hexAddress(voter),
            "|",
            decimal(nonce),
            "|",
            decimal(expiry)
        );
    }
}
