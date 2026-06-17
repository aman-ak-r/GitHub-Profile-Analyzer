const axios = require('axios');
const pool = require('../db');

// Helper function to get headers for GitHub API
const getGithubHeaders = () => {
    const headers = {
        'Accept': 'application/vnd.github.v3+json'
    };
    if (process.env.GITHUB_TOKEN) {
        headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
    }
    return headers;
};

exports.analyzeProfile = async (req, res) => {
    try {
        const username = req.params.username?.trim();

        if (!username) {
            return res.status(400).json({
                success: false,
                message: 'Username is required'
            });
        }

        // Check cache (less than 1 hour old)
        const [rows] = await pool.query(
            'SELECT * FROM github_profiles WHERE username = ?',
            [username]
        );

        if (rows.length > 0) {
            const profile = rows[0];
            const analyzedAt = new Date(profile.analyzed_at);
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

            if (analyzedAt > oneHourAgo) {
                return res.status(200).json({
                    success: true,
                    data: profile,
                    message: 'Retrieved from cache (analyzed less than 1 hour ago)'
                });
            }
        }

        let userData, reposData;

        try {
            // Fetch basic profile
            const userResponse = await axios.get(
                `https://api.github.com/users/${username}`,
                { headers: getGithubHeaders() }
            );
            userData = userResponse.data;

            // Fetch repos
            const reposResponse = await axios.get(
                `https://api.github.com/users/${username}/repos?per_page=100`,
                { headers: getGithubHeaders() }
            );
            reposData = reposResponse.data;
        } catch (error) {
            if (error.response && error.response.status === 404) {
                return res.status(404).json({
                    success: false,
                    message: 'GitHub user not found'
                });
            }
            return res.status(503).json({
                success: false,
                message: 'GitHub API unavailable',
                error: error.message
            });
        }

        // Calculate total stars and most used languages
        let totalStars = 0;
        const languagesCount = {};

        reposData.forEach(repo => {
            totalStars += repo.stargazers_count || 0;
            if (repo.language) {
                languagesCount[repo.language] = (languagesCount[repo.language] || 0) + 1;
            }
        });

        // Get top languages
        const mostUsedLanguages = Object.entries(languagesCount)
            .sort(([, a], [, b]) => b - a)
            .map(([language, count]) => ({ language, count }));

        const profileData = {
            username: userData.login,
            name: userData.name,
            avatar_url: userData.avatar_url,
            bio: userData.bio,
            location: userData.location,
            public_repos: userData.public_repos,
            followers: userData.followers,
            following: userData.following,
            total_stars: totalStars,
            most_used_languages: JSON.stringify(mostUsedLanguages),
            account_created_at: new Date(userData.created_at)
        };

        // Upsert into MySQL
        const query = `
            INSERT INTO github_profiles 
            (username, name, avatar_url, bio, location, public_repos, followers, following, total_stars, most_used_languages, account_created_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            name = VALUES(name),
            avatar_url = VALUES(avatar_url),
            bio = VALUES(bio),
            location = VALUES(location),
            public_repos = VALUES(public_repos),
            followers = VALUES(followers),
            following = VALUES(following),
            total_stars = VALUES(total_stars),
            most_used_languages = VALUES(most_used_languages),
            account_created_at = VALUES(account_created_at),
            analyzed_at = CURRENT_TIMESTAMP
        `;

        await pool.query(query, [
            profileData.username,
            profileData.name,
            profileData.avatar_url,
            profileData.bio,
            profileData.location,
            profileData.public_repos,
            profileData.followers,
            profileData.following,
            profileData.total_stars,
            profileData.most_used_languages,
            profileData.account_created_at
        ]);

        // Fetch the inserted/updated record to return
        const [updatedRows] = await pool.query(
            'SELECT * FROM github_profiles WHERE username = ?',
            [profileData.username]
        );

        res.status(200).json({
            success: true,
            data: updatedRows[0],
            message: 'Profile analyzed and saved successfully'
        });

    } catch (error) {
        console.error('Error analyzing profile:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while analyzing profile'
        });
    }
};

exports.getAllProfiles = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM github_profiles ORDER BY analyzed_at DESC');
        
        res.status(200).json({
            success: true,
            data: rows,
            message: 'Profiles retrieved successfully'
        });
    } catch (error) {
        console.error('Error retrieving profiles:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while retrieving profiles'
        });
    }
};

exports.getProfile = async (req, res) => {
    try {
        const username = req.params.username?.trim();

        if (!username) {
            return res.status(400).json({
                success: false,
                message: 'Username is required'
            });
        }

        const [rows] = await pool.query(
            'SELECT * FROM github_profiles WHERE username = ?',
            [username]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Profile not found in database'
            });
        }

        res.status(200).json({
            success: true,
            data: rows[0],
            message: 'Profile retrieved successfully'
        });
    } catch (error) {
        console.error('Error retrieving profile:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while retrieving profile'
        });
    }
};

exports.deleteProfile = async (req, res) => {
    try {
        const username = req.params.username?.trim();

        if (!username) {
            return res.status(400).json({
                success: false,
                message: 'Username is required'
            });
        }

        const [result] = await pool.query(
            'DELETE FROM github_profiles WHERE username = ?',
            [username]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Profile not found in database'
            });
        }

        res.status(200).json({
            success: true,
            data: {},
            message: 'Profile deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting profile:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while deleting profile'
        });
    }
};
