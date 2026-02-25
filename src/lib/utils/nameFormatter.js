/**
 * Utility function to format player names from full name to abbreviated format
 * @param {string} fullName - The full name (e.g., "Jayden Daniels")
 * @returns {string} - The abbreviated name (e.g., "J. Daniels")
 */
export const formatPlayerName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') {
    return fullName || '';
  }

  const nameParts = fullName.trim().split(' ');
  
  if (nameParts.length === 1) {
    // Single name, return as is
    return fullName;
  }
  
  if (nameParts.length === 2) {
    // First name and last name
    const [firstName, lastName] = nameParts;
    return `${firstName.charAt(0).toUpperCase()}. ${lastName}`;
  }
  
  // Multiple names (e.g., "C.J. Stroud")
  // Take first part as initial, rest as last name
  const [firstPart, ...restParts] = nameParts;
  const lastName = restParts.join(' ');
  return `${firstPart.charAt(0).toUpperCase()}. ${lastName}`;
};

/**
 * Utility function to format player name from firstname and lastname objects
 * @param {string} firstName - The first name
 * @param {string} lastName - The last name
 * @returns {string} - The abbreviated name (e.g., "J. Daniels")
 */
export const formatPlayerNameFromParts = (firstName, lastName) => {
  if (!firstName || !lastName) {
    return `${firstName || ''} ${lastName || ''}`.trim();
  }
  
  return `${firstName.charAt(0).toUpperCase()}. ${lastName}`;
};
