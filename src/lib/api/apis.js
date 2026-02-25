export const apis = {

  // Authentication APIs
    google_client_id:"/auth/google/client-id",
    google_validate_token:"/auth/google/validate-id-token",
    registration:"/auth/registration",
    login:"/auth/login",
  
  // User APIs
    user_profile:"/user/profile",

  // Featured Comparison APIs
    featured_comparison:"/featured-comparison",
    featured_comparison_list:"/featured-comparison/list",
    create_comment:"/featured-comparison/create-comment",
    get_comment:"/featured-comparison/comments",
    comment_delete:"/featured-comparison/comment-delete",
    vote:"/featured-comparison/vote",
    react:"/featured-comparison/comment-react",
    reactions:"/reactions",
    feature_comparison_react:"/reactions/feature-comparison/react",
    comment_react:"/reactions/comment/react",
    comment_reaction_aggregation:"/reactions/comment/reactionagg",
    reaction_aggregation:"/reactions/comparison/reactionagg",
    total_comments:"/reactions/total-comments",

  // QB Players Ranking APIs
    qb_players_rank:"/qb-players/rank",
    qb_players_default:"/qb-players/default",
    qb_players_create_rank:"/qb-players/create-rank",
    qb_players_consensus:"/qb-players/prev-rankings",
    qb_players_time_periods:"/qb-players/time-periods",
};