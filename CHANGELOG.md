# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [2.1.0](https://github.com/Dicelette/core/compare/v2.0.5...v2.1.0) (2026-12-30)

### Features

* **roll:** sort pool only ([2dfcc7b](https://github.com/Dicelette/core/commit/2dfcc7b61961bc1479eb343b83d5a7e916c7aab8))

## [2.0.5](https://github.com/Dicelette/core/compare/v2.0.4...v2.0.5) (2026-12-29)

### Bug Fixes

* **roll:** count exploding successes on every shared segment ([#16](https://github.com/Dicelette/core/issues/16)) ([63c137d](https://github.com/Dicelette/core/commit/63c137d18b63e8d1061624b506eb230dfafd6308))

## [2.0.4](https://github.com/Dicelette/core/compare/v2.0.3...v2.0.4) (2026-12-15)

## [2.0.3](https://github.com/Dicelette/core/compare/v2.0.2...v2.0.3) (2026-12-15)

## [2.0.2](https://github.com/Dicelette/core/compare/v2.0.1...v2.0.2) (2026-12-13)

### Bug Fixes

* **discord:** show dropped dice with the library d flag ([#13](https://github.com/Dicelette/core/issues/13)) ([1c7ea2a](https://github.com/Dicelette/core/commit/1c7ea2ab160fbc35a5fade9526b011f12e70c015))

## [2.0.1](https://github.com/Dicelette/core/compare/v2.0.0...v2.0.1) (2026-12-13)

## [2.0.0](https://github.com/Dicelette/core/compare/v1.29.10...v2.0.0) (2026-12-13)

### ⚠ BREAKING CHANGES

* migrate to @dice-roller/rpg-dice-roller v6 ([#9](https://github.com/Dicelette/core/issues/9))

### Features

* migrate to @dice-roller/rpg-dice-roller v6 ([#9](https://github.com/Dicelette/core/issues/9)) ([bd03a60](https://github.com/Dicelette/core/commit/bd03a60ef9d3b635d39e845110eb41d983c90302))

## [3.0.0](https://github.com/Dicelette/core/compare/v1.29.10...v3.0.0) (2026-12-13)

### ⚠ BREAKING CHANGES

* migrate to @dice-roller/rpg-dice-roller v6 ([#9](https://github.com/Dicelette/core/issues/9))

### Features

* migrate to @dice-roller/rpg-dice-roller v6 ([#9](https://github.com/Dicelette/core/issues/9)) ([bd03a60](https://github.com/Dicelette/core/commit/bd03a60ef9d3b635d39e845110eb41d983c90302))

## [2.0.0](https://github.com/Dicelette/core/compare/v1.29.10...v2.0.0) (2026-12-13)

### ⚠ BREAKING CHANGES

* migrate to @dice-roller/rpg-dice-roller v6 ([#9](https://github.com/Dicelette/core/issues/9))

### Features

* migrate to @dice-roller/rpg-dice-roller v6 ([#9](https://github.com/Dicelette/core/issues/9)) ([bd03a60](https://github.com/Dicelette/core/commit/bd03a60ef9d3b635d39e845110eb41d983c90302))

## [1.29.10](https://github.com/Dicelette/core/compare/v1.29.9...v1.29.10) (2026-11-23)

### Bug Fixes

* trim bracket comment surrounding spaces ([#2](https://github.com/Dicelette/core/issues/2)) ([4c172e0](https://github.com/Dicelette/core/commit/4c172e0fd7d92a53a95bf251d26fbaf3dd3ccb4e))

## [1.29.9](https://github.com/Dicelette/core/compare/v1.29.7...v1.29.9) (2026-09-24)

### Bug Fixes

* **shared-roll:** sort the output of the dice splited by ; ([c33709e](https://github.com/Dicelette/core/commit/c33709ec5bbe14530bc887ef22ad65bb472a022d))

## [1.29.8](https://github.com/Dicelette/core/compare/v1.29.7...v1.29.8) (2026-09-24)

### Bug Fixes

* **shared-roll:** sort the output of the dice splited by ; ([c33709e](https://github.com/Dicelette/core/commit/c33709ec5bbe14530bc887ef22ad65bb472a022d))

## [1.29.7](https://github.com/Dicelette/core/compare/v1.29.6...v1.29.7) (2026-09-24)

### Bug Fixes

* **shared:** shadowing var that replace the "real parameters" instead of the roll result and it brokes the shared rolls ([af6e702](https://github.com/Dicelette/core/commit/af6e702b790e6ea8b72b339a308b39ca4e7c848b))
## [1.29.6](https://github.com/Dicelette/core/compare/v1.29.5...v1.29.6) (2026-08-10)

### Bug Fixes

* **similarity:** improve handling of unknown replacements with parentheses ([bf00d5c](https://github.com/Dicelette/core/commit/bf00d5ccf14ebcd7324f881c3565263e57a6e9a1))
* **stats:** stop the shared STAT_MATCHER from carrying lastIndex between rolls ([52db402](https://github.com/Dicelette/core/commit/52db402eaa5d00e962493e49a174a71c4e74ef54))
## [1.29.5](https://github.com/Dicelette/core/compare/v1.29.4...v1.29.5) (2026-07-18)

### Bug Fixes

* **compare:** ReDoS on some condition in comparison ([a4b822c](https://github.com/Dicelette/core/commit/a4b822c1980070902c290be0a5135c2c5fa782b1))
## [1.29.4](https://github.com/Dicelette/core/compare/v1.29.3...v1.29.4) (2026-07-18)

### Bug Fixes

* **bulk:** can leads to some infinite because of a too big number of roll ([658c149](https://github.com/Dicelette/core/commit/658c149b6a87f90bfc348fbbd03659c1d0f43e47))
* **regex:** sometimes, text was not sanitized that leads to some ReDoS and CPU spikes ([629a128](https://github.com/Dicelette/core/commit/629a1287703a6aa40e8b345f997c9ec9fb99dc29))
## [1.29.3](https://github.com/Dicelette/core/compare/v1.29.2...v1.29.3) (2026-06-21)

## [1.29.2](https://github.com/Dicelette/core/compare/v1.29.1...v1.29.2) (2026-06-21)

## [1.29.1](https://github.com/Dicelette/core/compare/v1.29.0...v1.29.1) (2026-06-21)


### Bug Fixes

* enhance dice notation handling in formulas with new evaluation tests ([0d2c1ff](https://github.com/Dicelette/core/commit/0d2c1ffd2c10c65b7c1be120ab32c981c8a0f7ad))

## [1.29.0](https://github.com/Dicelette/core/compare/v1.28.5...v1.29.0) (2026-06-20)


### Features

* add custom formula validation function ([a30933c](https://github.com/Dicelette/core/commit/a30933cb2f13a22912a39c7c1c8224210e5c3911))

## [1.28.5](https://github.com/Dicelette/core/compare/v1.28.4...v1.28.5) (2026-06-15)

## [1.28.4](https://github.com/Dicelette/core/compare/v1.28.2...v1.28.4) (2026-06-05)


### Bug Fixes

* **bulk:** add validation for bulk dice input ([119535f](https://github.com/Dicelette/core/commit/119535f90bcabd271e340ef425d1cc70de8d2ced))

## [1.28.3](https://github.com/Dicelette/core/compare/v1.28.2...v1.28.3) (2026-04-28)


### Bug Fixes

* update critical block removal to use REMOVER_PATTERN for consistency ([a7ffd50](https://github.com/Dicelette/core/commit/a7ffd50169364cff5b9c3376d4472ee6cfee011f))

## [1.28.2](https://github.com/Dicelette/core/compare/v1.28.1...v1.28.2) (2026-04-21)

## [1.28.1](https://github.com/Dicelette/core/compare/v1.28.0...v1.28.1) (2026-04-16)

## [1.28.0](https://github.com/Dicelette/core/compare/v1.27.1...v1.28.0) (2026-04-16)


### Features

* add MIN_THRESHOLD_MATCH constant and implement regex utilities for dice type handling ([4219ef1](https://github.com/Dicelette/core/commit/4219ef1b10ac66a0e90b6d5df153f243e2af6365))

## [1.27.1](https://github.com/Dicelette/core/compare/v1.27.0...v1.27.1) (2026-04-16)

## [1.27.0](https://github.com/Dicelette/core/compare/v1.26.0...v1.27.0) (2026-04-08)


### Features

* simplify findBestStatMatch by removing partialSearch parameter and enhancing similarity calculation ([843cb1f](https://github.com/Dicelette/core/commit/843cb1f6c016f51bf84f29c3cfbc7e332ff01857))

## [1.26.0](https://github.com/Dicelette/core/compare/v1.25.1...v1.26.0) (2026-02-04)


### Features

* add similarity calculation functions and enhance findBestRecord logic ([5c7ceee](https://github.com/Dicelette/core/commit/5c7ceeeeb64ef14af699fff090a612726b3506ed))
* enhance similarity matching with partial search option ([beaf9f1](https://github.com/Dicelette/core/commit/beaf9f122a8a752c37079b6dbcff70f2838fbfe6))

## [1.25.1](https://github.com/Dicelette/core/compare/v1.25.0...v1.25.1) (2026-02-02)


### Bug Fixes

* getSortOrder should return `undefined` for unrecognized input ([8062a90](https://github.com/Dicelette/core/commit/8062a901599d8bad248908296359e1b189836b66))
* word boundary prevent to use `$d` ([cbdde6e](https://github.com/Dicelette/core/commit/cbdde6e0200bf3425191469dfeb85c472c0f7b82))

## [1.25.0](https://github.com/Dicelette/core/compare/v1.24.2...v1.25.0) (2026-02-02)


### Features

* **sort:** allow to sort order the results from bulk & sharedRolls ([28408ac](https://github.com/Dicelette/core/commit/28408acddf0e321bfc991104550365fe38b8b3a3))

## [1.24.2](https://github.com/Dicelette/core/compare/v1.24.1...v1.24.2) (2026-02-01)


### Bug Fixes

* more stricter `$` value replacement (should not match `$value`) anymore ([6825a67](https://github.com/Dicelette/core/commit/6825a67b63841f0d9eca715ceaafb087b19e9b41))

## [1.24.1](https://github.com/Dicelette/core/compare/v1.24.0...v1.24.1) (2026-01-01)


### Bug Fixes

* **curlyBrace:** allow combining math + comparator ([32228f7](https://github.com/Dicelette/core/commit/32228f7010e3440bb678d9e17e3092792cecd534))
* **sharedroll:** curly brace broken ([9826cda](https://github.com/Dicelette/core/commit/9826cda73e581eeec6bd2cc61af8852f5905ec94))
* **sort:** should insert the order at the end of the dice, before sign / comparison ([0731b41](https://github.com/Dicelette/core/commit/0731b414853384ac2cdbf79311e6a799be48e5b9))

## [1.24.0](https://github.com/Dicelette/core/compare/v1.23.1...v1.24.0) (2025-12-31)


### Features

* add an option in roll to add sort (using in a option in the bot) ([d92b155](https://github.com/Dicelette/core/commit/d92b155e53e8c580d96cc052080b2a0d6dce81b7))


### Bug Fixes

* add support for exploding dice with double sign comparisons ([5754ca5](https://github.com/Dicelette/core/commit/5754ca51988dd86afd3d02f705b8f48c82d6fd4a))
* bracket ([a918681](https://github.com/Dicelette/core/commit/a918681911f363ac4327b40404e8fe6e763a55cd))
* **bulk:** should keep * only in curly brace ([4543dbd](https://github.com/Dicelette/core/commit/4543dbd249fd6fda822d18e792546fed5b2797b2))
* output ([e05ccb8](https://github.com/Dicelette/core/commit/e05ccb8041b68075869a91a707ddcd5815e36252))
* stat not recognized properly ([eb13062](https://github.com/Dicelette/core/commit/eb13062c4c0fba769375d62843bf62f56df8a753))
* **trivial:** should detect trivial compare in bulk/shared roll ([c55e010](https://github.com/Dicelette/core/commit/c55e0105e667f0e1edd4ba779743b923ff1ad6e9))
* **trivial:** should detect trivial in shared roll too ([cb9514d](https://github.com/Dicelette/core/commit/cb9514da6337cc7ff611ab0427bef7c1966c5dd7))

## [1.23.1](https://github.com/Dicelette/core/compare/v1.23.0...v1.23.1) (2025-12-30)


### Bug Fixes

* **sharedRoll:** set isTrivial in shared if any comparison is trivial ([b27b4cb](https://github.com/Dicelette/core/commit/b27b4cb210fe8e87cf0cbae7e7d5d7110ab34b77))

## [1.23.0](https://github.com/Dicelette/core/compare/v1.22.3...v1.23.0) (2025-12-29)


### Features

* add pity support ([a0c9273](https://github.com/Dicelette/core/commit/a0c9273114678aa83e446828cd6459bca70f9bf3))


### Bug Fixes

* **trivial_compare:** refine comparison failure logic and update parameter handling ([cee1b34](https://github.com/Dicelette/core/commit/cee1b34beff725d89d8cfdffd6cc12bf6c05afb2))

## [1.22.3](https://github.com/Dicelette/core/compare/v1.22.2...v1.22.3) (2025-12-17)


### Bug Fixes

* better support for exploding dice ([4554257](https://github.com/Dicelette/core/commit/4554257d835b85c844f8078ac139676074e23b83))

## [1.22.2](https://github.com/Dicelette/core/compare/v1.22.1...v1.22.2) (2025-12-09)


### Bug Fixes

* **sharedRoll:** allow comments with space in the end of it ([aae8de6](https://github.com/Dicelette/core/commit/aae8de6561b4edd53d67587b480207374ce015d3))

## [1.22.1](https://github.com/Dicelette/core/compare/v1.22.0...v1.22.1) (2025-12-07)


### Bug Fixes

* improve number validation in statisticValueSchema and convertNumber function ([9504c5f](https://github.com/Dicelette/core/commit/9504c5f569bf5dfe79f098c71ed6a2ffc903f69b))

## [1.22.0](https://github.com/Dicelette/core/compare/v1.21.5...v1.22.0) (2025-12-07)


### Features

* allow negative stats ([1f1a438](https://github.com/Dicelette/core/commit/1f1a4380c1dd6ee05248c9aee28047ade10e2231))

## [1.21.5](https://github.com/Dicelette/core/compare/v1.21.4...v1.21.5) (2025-12-05)

## [1.21.4](https://github.com/Dicelette/core/compare/v1.21.3...v1.21.4) (2025-12-05)

## [1.21.3](https://github.com/Dicelette/core/compare/v1.21.2...v1.21.3) (2025-12-02)


### Bug Fixes

* shared with dice parenthesis ([3bdeada](https://github.com/Dicelette/core/commit/3bdeada93447de613787ca73c4c6d307a3cab285))

## [1.21.2](https://github.com/Dicelette/core/compare/v1.21.1...v1.21.2) (2025-12-01)


### Bug Fixes

* replace formula in dice before rolling to prevent errors ([322b0bc](https://github.com/Dicelette/core/commit/322b0bc732027054ccae126bd2d2b5be7dc88591))

## [1.21.1](https://github.com/Dicelette/core/compare/v1.21.0...v1.21.1) (2025-11-25)


### Bug Fixes

* should support fudge ([65dd53f](https://github.com/Dicelette/core/commit/65dd53fd9f25e86921825a0f83995d470b00e43d))

## [1.21.0](https://github.com/Dicelette/core/compare/v1.20.1...v1.21.0) (2025-11-23)


### Features

* better matching stats in generateStatsDice ([85a2db1](https://github.com/Dicelette/core/commit/85a2db14d717c72b1ace340fb6771b581ee530ef))

## [1.20.1](https://github.com/Dicelette/core/compare/v1.20.0...v1.20.1) (2025-11-18)

## [1.20.0](https://github.com/Dicelette/core/compare/v1.19.0...v1.20.0) (2025-11-18)


### Features

* **dice:** add engine parameter to various functions for improved randomness control ([d14a3e7](https://github.com/Dicelette/core/commit/d14a3e7880b8ed62845b3dd06cdd525554de0ac2))

## [1.19.0](https://github.com/Dicelette/core/compare/v1.18.5...v1.19.0) (2025-11-18)


### Features

* **dice-utils:** add engine parameter to roll function and update dependencies ([c468bdc](https://github.com/Dicelette/core/commit/c468bdcbff0f4a8d10b2716dcf221ca91c337855))

## [1.18.5](https://github.com/Dicelette/core/compare/v1.18.4...v1.18.5) (2025-09-16)

## [1.18.4](https://github.com/Dicelette/core/compare/v1.18.3...v1.18.4) (2025-09-16)

## [1.18.3](https://github.com/Dicelette/core/compare/v1.18.2...v1.18.3) (2025-09-08)

## [1.18.2](https://github.com/Dicelette/core/compare/v1.18.1...v1.18.2) (2025-09-08)


### Bug Fixes

* **verify:template:** should throw an error when the dice type includes CRITICAL (cs/cf) ([a5cf60f](https://github.com/Dicelette/core/commit/a5cf60f6630894b75a77f6ae6f5de05b9c710dec))

## [1.18.1](https://github.com/Dicelette/core/compare/v1.18.0...v1.18.1) (2025-06-19)


### Bug Fixes

* allow dice in detect critical + remove the * for natural dice ([1a77dc3](https://github.com/Dicelette/core/commit/1a77dc32a7d11f13e41a138fdb8b711a1fb64d8d))

## [1.18.0](https://github.com/Dicelette/core/compare/v1.17.0...v1.18.0) (2025-06-19)


### Features

* allow cs/cf in dice as `{xx}` ([9595c6c](https://github.com/Dicelette/core/commit/9595c6cf79f86a1f8c49383085036d7bb895a15c))

## [1.17.0](https://github.com/Dicelette/core/compare/v1.16.0...v1.17.0) (2025-06-14)


### Features

* add force distribution ([58073f5](https://github.com/Dicelette/core/commit/58073f5c77bd923e6cf2bf4ac49ccf92a1e0f48c))

## [1.16.0](https://github.com/Dicelette/core/compare/v1.15.0...v1.16.0) (2025-06-10)


### Features

* support for target success dice pool ([008e60d](https://github.com/Dicelette/core/commit/008e60d78ad4f92c3faea2a6f5e6c8fcef6f8f92))

## [1.15.0](https://github.com/Dicelette/core/compare/v1.14.4...v1.15.0) (2025-06-03)


### Features

* **verify:template:** allow to skip the complete verification and return the parsed ([318e5a5](https://github.com/Dicelette/core/commit/318e5a58e76260d9697def0813e71ebdf6b4ffa1))

## [1.14.4](https://github.com/Dicelette/core/compare/v1.14.3...v1.14.4) (2025-06-03)


### Bug Fixes

* zod thrown an error for invalid template if 0 but should not ([ec3a1af](https://github.com/Dicelette/core/commit/ec3a1af3f67532758f97c9d644c69f89a771136c))

## [1.14.3](https://github.com/Dicelette/core/compare/v1.14.2...v1.14.3) (2025-05-08)


### Bug Fixes

* allow multiple `{exp||default}` in a diceType/damage dice. ([3931bab](https://github.com/Dicelette/core/commit/3931babfd9fdbec89c407ec654939989e1b0b5ba))

## [1.14.2](https://github.com/Dicelette/core/compare/v1.14.1...v1.14.2) (2025-05-08)


### Bug Fixes

* use exec for groups naming instead of match ([138980e](https://github.com/Dicelette/core/commit/138980ee1c002c7e2bcd82875f5178f6d9558633))

## [1.14.1](https://github.com/Dicelette/core/compare/v1.14.0...v1.14.1) (2025-05-08)


### Bug Fixes

* allow to set as `{exp||2}` ([3705e04](https://github.com/Dicelette/core/commit/3705e04b809a70dda9a21aec42a69d6e35870b65))

## [1.14.0](https://github.com/Dicelette/core/compare/v1.13.0...v1.14.0) (2025-05-08)


### Features

* allow default value in {exp} in the form of `{exp || defaultValue}` ([5d8be15](https://github.com/Dicelette/core/commit/5d8be156a4a716fb4f261cebbdb462c9c5dc1583))

## [1.13.0](https://github.com/Dicelette/core/compare/v1.12.7...v1.13.0) (2025-05-08)


### Features

* allow {exp} in diceType ([e75d94e](https://github.com/Dicelette/core/commit/e75d94e491ef3d1d6fd9177ab4bf2ebb2f061f8b))

## [1.12.7](https://github.com/Dicelette/core/compare/v1.12.6...v1.12.7) (2025-05-07)


### Bug Fixes

* should replace the {exp} with a "valid" number (generated randomly) ([fdedb01](https://github.com/Dicelette/core/commit/fdedb01646fdc081ffda7761e6c6b3dab74c5c1f))

## [1.12.6](https://github.com/Dicelette/core/compare/v1.12.5...v1.12.6) (2025-05-06)

## [1.12.5](https://github.com/Dicelette/core/compare/v1.12.4...v1.12.5) (2025-05-06)


### Bug Fixes

* **verifyTemplate:** when testing registered dice, replace the {exp} by 1 to validate ([285c5bf](https://github.com/Dicelette/core/commit/285c5bfde4e58478ce82c45e6fbae27a7ebc3a4a))

## [1.12.4](https://github.com/Dicelette/core/compare/v1.12.3...v1.12.4) (2025-05-06)


### Bug Fixes

* **verifyTemplate:** in case where there are no statistic, the dice was returned without replacing the {exp} and other expr. ([16859f3](https://github.com/Dicelette/core/commit/16859f3a48bee454b4b78bc089ce18a1a0c6659d))

## [1.12.3](https://github.com/Dicelette/core/compare/v1.12.2...v1.12.3) (2025-02-18)

## [1.12.2](https://github.com/Dicelette/core/compare/v1.12.1...v1.12.2) (2025-02-12)


### Bug Fixes

* **dice:** remove leading '+' from dice string in roll function ([9e2aee9](https://github.com/Dicelette/core/commit/9e2aee9e70283e1fe0d6bca41a97120e917911d8))
* **utils:** rename variable for clarity in replaceFormulaInDice function ([40b619b](https://github.com/Dicelette/core/commit/40b619bc03f9405aa119612b7a4e0448512b43ee))

## [1.12.1](https://github.com/Dicelette/core/compare/v1.12.0...v1.12.1) (2025-02-11)


### Bug Fixes

* **dice:** use {exp} to prevent colliding with {{exp}} stats name ([05fab86](https://github.com/Dicelette/core/commit/05fab86ed7d8e6a89f434bbf23b2c76ff95b158a))

## [1.12.0](https://github.com/Dicelette/core/compare/v1.11.7...v1.12.0) (2025-02-11)


### Features

* **verify:template:** replace {{exp}} placeholder with default value in dice evaluation ([6e33ab3](https://github.com/Dicelette/core/commit/6e33ab3acce0c96f801c850b9d7906c688a77c93))

## [1.11.7](https://github.com/Dicelette/core/compare/v1.11.6...v1.11.7) (2025-02-09)


### Bug Fixes

* **sharedRoll:** comments with parenthesis collide with hidden main dice ([db82c33](https://github.com/Dicelette/core/commit/db82c33789374148bc3105acb2fc7af603c27879))

## [1.11.6](https://github.com/Dicelette/core/compare/v1.11.5...v1.11.6) (2025-02-09)


### Bug Fixes

* **sharedRoll:** comments for roll shouldn't be used as global command ([e65fbab](https://github.com/Dicelette/core/commit/e65fbab04c8c1f255a6ce5b1732b9ecbaaa07634))

## [1.11.5](https://github.com/Dicelette/core/compare/v1.11.4...v1.11.5) (2024-12-31)


### Bug Fixes

* **utils:** should standardize dice when using generateStats ([3a56ec8](https://github.com/Dicelette/core/commit/3a56ec804d73e25527d488eba7b1b67a3e8044f7))

## [1.11.4](https://github.com/Dicelette/core/compare/v1.11.3...v1.11.4) (2024-12-21)


### Bug Fixes

* **sharedRoll:** add a specific icon for the dice main, allowing a better replacement for the success text ([2763c5a](https://github.com/Dicelette/core/commit/2763c5aa727f6fa987cfa6524253320ab94499b7))

## [1.11.3](https://github.com/Dicelette/core/compare/v1.11.2...v1.11.3) (2024-12-21)

## [1.11.2](https://github.com/Dicelette/core/compare/v1.11.1...v1.11.2) (2024-12-21)


### Bug Fixes

* **utils:** improve stat replacement ([b00563c](https://github.com/Dicelette/core/commit/b00563c97e95ae525ffaec6167fbeb35bf9979a2))

## [1.11.1](https://github.com/Dicelette/core/compare/v1.11.0...v1.11.1) (2024-12-20)


### Bug Fixes

* **sharedRoll:** allow comparison with non & roll ([d3845d6](https://github.com/Dicelette/core/commit/d3845d67e5f152a01a5461a45e6ad14b845f248d))

## [1.11.0](https://github.com/Dicelette/core/compare/v1.10.1...v1.11.0) (2024-12-20)


### Features

* **sharedRoll:** allow comment per roll ([6d5965b](https://github.com/Dicelette/core/commit/6d5965bed0efa31592334348b3267a1b33c95ad0))


### Bug Fixes

* **roll:** use named group for comments ([040f7f9](https://github.com/Dicelette/core/commit/040f7f9985da21f33c791ba001489271d541697d))

## [1.10.1](https://github.com/Dicelette/core/compare/v1.10.0...v1.10.1) (2024-12-20)


### Bug Fixes

* allow multiple dice with ; without needing & ([3a136ea](https://github.com/Dicelette/core/commit/3a136ea175d8ab1d22c350f4e8d25f94fdc843f1))

## [1.10.0](https://github.com/Dicelette/core/compare/v1.9.1...v1.10.0) (2024-12-20)


### Features

* **sharedRoll:** allow to hide the main dice in sharedRoll (using parenthesis) ([e162b94](https://github.com/Dicelette/core/commit/e162b94385ecb95a2ddb6256c575b9ca6de20139))

## [1.9.1](https://github.com/Dicelette/core/compare/v1.9.0...v1.9.1) (2024-12-13)

## [1.9.0](https://github.com/Dicelette/core/compare/v1.8.7...v1.9.0) (2024-12-13)


### Features

* **interfaces:** add optional exclude field to schema ([df6d0a1](https://github.com/Dicelette/core/commit/df6d0a1cacec2bcee1bb8375e97a98232b9bb2ec))
* **utils:** add dollarValue parameter to generateStatsDice function ([e17e528](https://github.com/Dicelette/core/commit/e17e528e18cc6146c8dc69f8442d2e93b13ba492))

## [1.8.7](https://github.com/Dicelette/core/compare/v1.8.6...v1.8.7) (2024-12-12)


### Bug Fixes

* **dice:** handle non-dice throw evaluation in parseDice function ([2eb2846](https://github.com/Dicelette/core/commit/2eb2846bf9129feec58904bf8d861053fe2e8277))

## [1.8.6](https://github.com/Dicelette/core/compare/v1.8.5...v1.8.6) (2024-12-12)

## [1.8.5](https://github.com/Dicelette/core/compare/v1.8.4...v1.8.5) (2024-12-11)

## [1.8.4](https://github.com/Dicelette/core/compare/v1.8.3...v1.8.4) (2024-12-11)


### Bug Fixes

* **custom-critical:** forgot to  update zod to add "affectSkill" boolean ([023535d](https://github.com/Dicelette/core/commit/023535d804d78c9a06d742d16ed3cde5022d65fa))

## [1.8.3](https://github.com/Dicelette/core/compare/v1.8.2...v1.8.3) (2024-12-11)

## [1.8.2](https://github.com/Dicelette/core/compare/v1.8.1...v1.8.2) (2024-12-11)

## [1.8.1](https://github.com/Dicelette/core/compare/v1.8.0...v1.8.1) (2024-12-10)

## [1.8.0](https://github.com/Dicelette/core/compare/v1.7.0...v1.8.0) (2024-12-10)


### Features

* add affectSkill option to custom critical on dbD command ([39d6fa8](https://github.com/Dicelette/core/commit/39d6fa8b28f84fda172b423e2e49f889b627ef6e))

## [1.7.0](https://github.com/Dicelette/core/compare/v1.6.0...v1.7.0) (2024-12-09)


### Features

* **dice:** enhance dice comparison with roll detail ([d9ec47e](https://github.com/Dicelette/core/commit/d9ec47ef113f900ae4a5f1d0cdbe4ade68c364ec))

## [1.6.1](https://github.com/Dicelette/core/compare/v1.6.0...v1.6.1) (2024-12-08)

## [1.6.0](https://github.com/Dicelette/core/compare/v1.5.2...v1.6.0) (2024-12-07)


### Features

* add schema for people that use the template in VSCode ([bedfe4a](https://github.com/Dicelette/core/commit/bedfe4a57242cc65076cada0cddd855b93eb5ced))
* **custom-critical:** introduce custom critical value in template. ([d57d968](https://github.com/Dicelette/core/commit/d57d96861d92a81cb096b73f4473ad0718c2c147))

## [1.5.2](https://github.com/Dicelette/core/compare/v1.5.1...v1.5.2) (2024-12-06)


### Bug Fixes

* **standardize:** multiple formula not parsed correctly ([8253bed](https://github.com/Dicelette/core/commit/8253bed46e1273187a1483b5d67a6ca44bcb22e7))

## [1.5.1](https://github.com/Dicelette/core/compare/v1.5.0...v1.5.1) (2024-12-01)


### Bug Fixes

* multiple formula not parsed correctly ([d28eaca](https://github.com/Dicelette/core/commit/d28eaca96d934f31e8fdeb4336f0146bc6e92d1f))

## [1.5.0](https://github.com/Dicelette/core/compare/v1.4.7...v1.5.0) (2024-12-01)


### Features

* parse the template using zod ([69bdd3b](https://github.com/Dicelette/core/commit/69bdd3bfb1caa29211dbd7117a4b088f7ca23fe3))

## [1.4.7](https://github.com/Dicelette/core/compare/v1.4.6...v1.4.7) (2024-12-01)


### Bug Fixes

* prevent 0 when generating a random stats ([c858d8f](https://github.com/Dicelette/core/commit/c858d8f9489fd63e5f9aa203ad95784fc99d2421))

## [1.4.6](https://github.com/Dicelette/core/compare/v1.4.5...v1.4.6) (2024-11-30)


### Bug Fixes

* **evalStatsDice:** only kept the last value when multiple stats are used in skill ([6bc4776](https://github.com/Dicelette/core/commit/6bc4776296934fe264aa85b861300c75a0ec3e76))

## [1.4.5](https://github.com/Dicelette/core/compare/v1.4.4...v1.4.5) (2024-11-30)


### Bug Fixes

* in some condition, doesn't found the max/min of a stat ([4119a35](https://github.com/Dicelette/core/commit/4119a35dbe84804197a4b83a4f6601758b778b9f))
* rolling 0 if no min is set ([68c5857](https://github.com/Dicelette/core/commit/68c58570babcbc83b5774accf25fdbcc91e0a461))
* **standardize:** standardize issue when parsing dice skill ([a84613a](https://github.com/Dicelette/core/commit/a84613aa5ae46f133e9e8d0b22116169b0009eb6))
* when doing roll with some replacement, trimEnd() to prevent error during roll. ([bc169c6](https://github.com/Dicelette/core/commit/bc169c6d4ec61bcf689aa1ffbcb00c578346657f))

## [1.4.4](https://github.com/Dicelette/core/compare/v1.4.3...v1.4.4) (2024-11-29)


### Bug Fixes

* switch to uniformize lib ([43e5884](https://github.com/Dicelette/core/commit/43e58840a7bd90e52281d6268f67542e637b7ec2))

## [2.0.0](https://github.com/Dicelette/core/compare/v1.4.3...v2.0.0) (2024-11-29)


### ⚠ BREAKING CHANGES

* Fix typo in combinaison ⇒ combinaison

### Bug Fixes

* switch to uniformize lib ([51852e4](https://github.com/Dicelette/core/commit/51852e428f0ff518141dea6ba8ee2ab4f6583514))

## [1.4.3](https://github.com/Dicelette/core/compare/v1.4.2...v1.4.3) (2024-10-26)

## [1.4.2](https://github.com/Dicelette/core/compare/v1.4.1...v1.4.2) (2024-10-25)


### Bug Fixes

* typo in dice ([8b4dc00](https://github.com/Dicelette/core/commit/8b4dc00717c9b6ea0c2689b29c144642738ba7c3))

## [1.4.1](https://github.com/Dicelette/core/compare/v1.4.0...v1.4.1) (2024-10-25)

## [1.4.0](https://github.com/Dicelette/core/compare/v1.2.1...v1.4.0) (2024-10-25)


### Features

* allow minimal multiple dice with keeping the roll with syntax "dice;formula1;formula2..." ([811889a](https://github.com/Dicelette/core/commit/811889a15b961d34debe3e58d2d7c226c3e719fa))
* allow to compare value in the dices formulae ([8e23478](https://github.com/Dicelette/core/commit/8e23478492879600f4e01fff7f4ba771c92033c3))
* allow to use dice in ; formula ([3c86f88](https://github.com/Dicelette/core/commit/3c86f88baf71fd3194b893b7648cd1e609f60b2d))

## [1.2.1](https://github.com/Dicelette/core/compare/v1.2.0...v1.2.1) (2024-06-17)

## 1.2.0 (2024-06-17)


### Features

* export error for ts type ([873c2f1](https://github.com/Dicelette/core/commit/873c2f172527d9d6b1f527e1fc87bb3e6c17ecf8))


### Bug Fixes

* add custom error for better reading in bot/doc ([e97397b](https://github.com/Dicelette/core/commit/e97397b2ed847536ef34b744f199fec69c455856))
* forgot to verify if a diceTYpe is valid ([ed91a3c](https://github.com/Dicelette/core/commit/ed91a3cf70fd89b5109c0a0082af70abf3b033ab))
