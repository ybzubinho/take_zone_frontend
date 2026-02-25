# Google Sign-In Debug Guide

## How to Enable Debug Mode

To enable detailed logging for Google Sign-in issues, open your browser's developer console and run:

```javascript
localStorage.setItem('debugGoogleSignIn', 'true');
```

Then refresh the page and try signing in again. You'll see detailed logs in the console.

To disable debug mode:

```javascript
localStorage.removeItem('debugGoogleSignIn');
```

## Common Issues and Solutions

### 1. "Failed to initialize Google Sign-In"
- **Cause**: Unable to fetch Google client ID from backend
- **Check**: Network tab for API call to `/auth/google/client-id`
- **Solution**: Verify backend is running and API endpoint is accessible

### 2. "Sign-in failed. Please try again."
- **Cause**: Token validation failed on backend
- **Check**: Network tab for API call to `/auth/google/validate-id-token`
- **Solution**: Verify backend token validation logic

### 3. "Network error"
- **Cause**: Connection issues or timeout
- **Solution**: Check internet connection, try again, or refresh page

### 4. "Invalid response from server"
- **Cause**: Backend returning unexpected response format
- **Check**: Console logs for actual response structure
- **Solution**: Update response handling or fix backend response format

## Debug Information

When debug mode is enabled, you'll see logs for:
- Client ID fetching process
- Google credential response details
- API call responses
- Token validation results
- Retry attempts with backoff

## Manual Testing Steps

1. Enable debug mode
2. Open browser developer tools (F12)
3. Go to Console tab
4. Try Google Sign-in
5. Check for error messages and network requests
6. Look for specific error patterns in the logs

## Retry Mechanism

The component now includes:
- Automatic retry with exponential backoff (1s, 2s, 4s delays)
- Manual retry button
- Page refresh option
- Retry counter display

## Error Messages

The component now provides more specific error messages:
- Network errors
- Server errors (5xx)
- Authentication errors (401)
- Token validation errors
- Connection timeouts
