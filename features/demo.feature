Feature: Self-healing locators

  Scenario: Falls back to an alternative selector when primary breaks
    Given I open the inline demo page
    When I click the submit button
    Then the status should be "clicked"
