<?php
/**
 * MasterStudy Child Theme Functions
 * * This file contains all custom functions for the MasterStudy Child Theme.
 *
 * @package MasterStudy-Child
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

// Clean any existing output buffers
if (ob_get_level()) {
    ob_end_clean();
}

// ---
## Zoho CRM Integration Class

/**
 * Class ZohoCRM_Integration
 *
 * Handles Zoho CRM integration including OAuth, test lead sending,
 * user registration leads, and WooCommerce cart leads.
 */
class ZohoCRM_Integration {
    private $client_id = '1000.CDPVS2EMY8ZDP10QETJ82WFNHEAP1L';
    private $client_secret = '9fd77c229f1e04ea5adabe3737e91ede654c4e3ec0';
    private $redirect_uri;
    private $accounts_url = 'https://accounts.zoho.in';
    private $api_domain = 'https://www.zohoapis.in';

    public function __construct() {
        $this->redirect_uri = admin_url('admin-post.php?action=zoho_oauth_callback');

        // OAuth handlers
        add_action('admin_post_zoho_oauth_callback', [$this, 'handle_oauth_callback']);
        add_action('admin_post_zoho_revoke', [$this, 'handle_revoke']);
        
        // Test lead functionality
        add_action('admin_post_send_test_lead', [$this, 'send_test_lead']);
        
        // Admin interface
        add_action('admin_menu', [$this, 'add_admin_menu']);
        add_action('admin_init', [$this, 'register_settings']);
        
        // Shortcodes
        add_shortcode('zoho_auth_link', [$this, 'auth_link_shortcode']);
        add_shortcode('zoho_send_test_lead', [$this, 'send_test_lead_shortcode']);
        
        // User registration hook
        add_action('user_register', [$this, 'create_lead_from_user_registration'], 10, 1);
        
        // WooCommerce cart hook
        add_action('woocommerce_add_to_cart', [$this, 'create_lead_from_add_to_cart'], 10, 6);
    }

    /**
     * Adds the Zoho CRM settings page and a sub-menu for sending test leads to the WordPress admin menu.
     */
    public function add_admin_menu() {
        add_menu_page(
            'Zoho CRM Settings',
            'Zoho CRM',
            'manage_options',
            'zoho-crm-settings',
            [$this, 'settings_page'],
            'dashicons-cloud',
            80
        );

        add_submenu_page(
            'zoho-crm-settings',
            'Send Test Lead',
            'Send Test Lead',
            'manage_options',
            'send-test-lead',
            [$this, 'test_lead_page']
        );
    }

    /**
     * Registers the plugin's settings fields in the WordPress options table.
     */
    public function register_settings() {
        register_setting('zoho_crm_settings', 'zoho_access_token');
        register_setting('zoho_crm_settings', 'zoho_refresh_token');
        register_setting('zoho_crm_settings', 'zoho_api_domain');
        register_setting('zoho_crm_settings', 'zoho_organization_id');
    }

    /**
     * Generates the Zoho OAuth authorization URL.
     *
     * @return string The URL for Zoho OAuth authorization.
     */
    public function get_auth_url() {
        $scope = urlencode('ZohoCRM.settings.ALL,ZohoCRM.modules.ALL,ZohoCRM.org.READ,AaaServer.profile.Read,profile');
        return $this->accounts_url . '/oauth/v2/auth?' . http_build_query([
            'scope' => $scope,
            'client_id' => $this->client_id,
            'response_type' => 'code',
            'access_type' => 'offline',
            'redirect_uri' => $this->redirect_uri,
            'prompt' => 'consent'
        ]);
    }

    /**
     * Displays the Zoho CRM integration settings page in the WordPress admin.
     */
    public function settings_page() {
        ?>
        <div class="wrap">
            <h1>Zoho CRM Integration Settings</h1>

            <?php if (isset($_GET['auth_success'])): ?>
                <div class="notice notice-success is-dismissible"><p>✅ Connected to Zoho CRM successfully.</p></div>
            <?php endif; ?>

            <form method="post" action="options.php">
                <?php
                settings_fields('zoho_crm_settings');
                do_settings_sections('zoho_crm_settings');
                ?>
                <table class="form-table">
                    <tr>
                        <th>Authorization</th>
                        <td>
                            <?php if (!get_option('zoho_access_token')): ?>
                                <p><a href="<?php echo esc_url($this->get_auth_url()); ?>" class="button button-primary">Authorize with Zoho CRM</a></p>
                            <?php else: ?>
                                <p>✅ Connected</p>
                                <p>
                                    <a href="<?php echo wp_nonce_url(admin_url('admin-post.php?action=zoho_revoke'), 'zoho_revoke_nonce'); ?>" class="button button-secondary">Revoke Access</a>
                                </p>
                            <?php endif; ?>
                        </td>
                    </tr>
                    <tr>
                        <th>Access Token</th>
                        <td><input type="text" class="regular-text" value="<?php echo esc_attr(get_option('zoho_access_token')); ?>" readonly></td>
                    </tr>
                    <tr>
                        <th>Refresh Token</th>
                        <td><input type="text" class="regular-text" value="<?php echo esc_attr(get_option('zoho_refresh_token')); ?>" readonly></td>
                    </tr>
                    <tr>
                        <th>API Domain</th>
                        <td><input type="text" name="zoho_api_domain" value="<?php echo esc_attr(get_option('zoho_api_domain', $this->api_domain)); ?>" class="regular-text"></td>
                    </tr>
                    <tr>
                        <th>Organization ID</th>
                        <td>
                            <input type="text" name="zoho_organization_id" value="<?php echo esc_attr(get_option('zoho_organization_id')); ?>" class="regular-text">
                            <p class="description">Settings > Developer Space > APIs</p>
                        </td>
                    </tr>
                </table>
                <?php submit_button(); ?>
            </form>
        </div>
        <?php
    }

    /**
     * Displays the test lead sending page in the WordPress admin.
     */
    public function test_lead_page() {
        ?>
        <div class="wrap">
            <h1>Send Test Lead</h1>
            <form method="post" action="<?php echo admin_url('admin-post.php'); ?>">
                <input type="hidden" name="action" value="send_test_lead">
                <?php wp_nonce_field('send_test_lead_nonce'); ?>
                <p><input type="submit" class="button button-primary" value="Send Test Lead to Zoho CRM"></p>
            </form>
        </div>
        <?php
    }

    /**
     * Handles the OAuth callback from Zoho after authorization.
     * Exchanges the authorization code for access and refresh tokens.
     */
    public function handle_oauth_callback() {
        if (!isset($_GET['code'])) wp_die('❌ Authorization code not found.');
        $code = sanitize_text_field($_GET['code']);

        $response = wp_remote_post($this->accounts_url . '/oauth/v2/token', [
            'body' => [
                'code' => $code,
                'client_id' => $this->client_id,
                'client_secret' => $this->client_secret,
                'redirect_uri' => $this->redirect_uri,
                'grant_type' => 'authorization_code',
            ],
        ]);

        $body = json_decode(wp_remote_retrieve_body($response), true);
        if (!empty($body['access_token']) && !empty($body['refresh_token'])) {
            update_option('zoho_access_token', $body['access_token']);
            update_option('zoho_refresh_token', $body['refresh_token']);
            if (isset($body['api_domain'])) {
                update_option('zoho_api_domain', $body['api_domain']);
            }
            wp_redirect(admin_url('admin.php?page=zoho-crm-settings&auth_success=1'));
            exit;
        } else {
            wp_die('❌ Failed to retrieve tokens: <pre>' . print_r($body, true) . '</pre>');
        }
    }

    /**
     * Handles the revocation of Zoho CRM access.
     * Deletes stored tokens and redirects to the settings page.
     */
    public function handle_revoke() {
        if (!current_user_can('manage_options') || !check_admin_referer('zoho_revoke_nonce')) {
            wp_die('Unauthorized request');
        }
        delete_option('zoho_access_token');
        delete_option('zoho_refresh_token');
        delete_option('zoho_api_domain');
        wp_redirect(admin_url('admin.php?page=zoho-crm-settings'));
        exit;
    }

    /**
     * Refreshes the Zoho access token using the stored refresh token.
     *
     * @return string|bool The new access token on success, false on failure.
     */
    public function refresh_access_token() {
        $refresh_token = get_option('zoho_refresh_token');
        if (!$refresh_token) return false;

        $response = wp_remote_post($this->accounts_url . '/oauth/v2/token', [
            'body' => [
                'refresh_token' => $refresh_token,
                'client_id' => $this->client_id,
                'client_secret' => $this->client_secret,
                'grant_type' => 'refresh_token',
            ],
        ]);

        $body = json_decode(wp_remote_retrieve_body($response), true);
        if (!empty($body['access_token'])) {
            update_option('zoho_access_token', $body['access_token']);
            return $body['access_token'];
        }
        return false;
    }

    /**
     * Makes an authenticated API request to Zoho CRM.
     * Automatically handles access token refreshing if needed.
     *
     * @param string $endpoint The API endpoint (e.g., 'Leads').
     * @param string $method The HTTP method (GET, POST, PUT, DELETE).
     * @param array $data The data to send in the request body.
     * @return array|WP_Error The API response or a WP_Error object on failure.
     */
    public function make_api_request($endpoint, $method = 'GET', $data = []) {
        $access_token = get_option('zoho_access_token');
        $api_domain = get_option('zoho_api_domain', $this->api_domain);
        $url = rtrim($api_domain, '/') . '/crm/v2/' . ltrim($endpoint, '/');

        $args = [
            'method' => $method,
            'headers' => [
                'Authorization' => 'Zoho-oauthtoken ' . $access_token,
                'Content-Type' => 'application/json',
            ],
            'timeout' => 45, // Set a higher timeout for API requests
        ];

        if (!empty($data)) {
            $args['body'] = json_encode($data);
        }

        $response = wp_remote_request($url, $args);

        // If access token is expired, try to refresh and retry the request
        if (wp_remote_retrieve_response_code($response) === 401) {
            $new_token = $this->refresh_access_token();
            if ($new_token) {
                $args['headers']['Authorization'] = 'Zoho-oauthtoken ' . $new_token;
                $response = wp_remote_request($url, $args);
            }
        }

        return $response;
    }

    /**
     * Sends a hardcoded test lead to Zoho CRM.
     * This is triggered from the admin page or via shortcode.
     */
    public function send_test_lead() {
        if (!current_user_can('manage_options') || !check_admin_referer('send_test_lead_nonce')) {
            wp_die('Unauthorized request');
        }

        $lead_data = [
            'data' => [[
                'Company' => 'Test Company',
                'Last_Name' => 'Test',
                'First_Name' => 'Lead',
                'Email' => 'testlead@example.com',
                'Phone' => '1234567890',
                'Lead_Source' => 'Website Test Button' // Changed lead source for clarity
            ]]
        ];

        $response = $this->make_api_request('Leads', 'POST', $lead_data);

        if (is_wp_error($response)) {
            wp_die('❌ Failed to send lead: ' . $response->get_error_message());
        }

        $body = json_decode(wp_remote_retrieve_body($response), true);
        echo '<div class="wrap"><h1>Test Lead Result</h1><pre>' . print_r($body, true) . '</pre></div>';
        exit;
    }

    /**
     * Shortcode to trigger sending a test lead.
     * Requires the user to be logged in and have 'manage_options' capability.
     */
    public function send_test_lead_shortcode() {
        if (!get_option('zoho_access_token')) {
            return '<p>❌ Not connected to Zoho CRM</p>';
        }
        
        // This shortcode is primarily for testing.
        if (current_user_can('manage_options')) {
            $nonce = wp_create_nonce('send_test_lead_nonce');
            $action_url = admin_url('admin-post.php');
            return "<form method='post' action='{$action_url}'><input type='hidden' name='action' value='send_test_lead'><input type='hidden' name='_wpnonce' value='{$nonce}'><input type='submit' class='button' value='Send Frontend Test Lead'></form>";
        } else {
            return '<p>You do not have permission to send test leads.</p>';
        }
    }

    /**
     * Shortcode to display a Zoho CRM authorization link.
     */
    public function auth_link_shortcode() {
        if (!get_option('zoho_access_token')) {
            return '<a href="' . esc_url($this->get_auth_url()) . '" class="button">Connect to Zoho CRM</a>';
        } else {
            return '<p>✅ Already connected to Zoho CRM</p>';
        }
    }

    /**
     * Create a lead in Zoho when a new user registers on the WordPress site.
     *
     * @param int $user_id The ID of the newly registered user.
     */
   public function create_lead_from_user_registration($user_id) {
        // Only proceed if Zoho CRM is connected
        if (!get_option('zoho_access_token')) {
            return;
        }
        
        // Check if we've already processed this user
        if (get_user_meta($user_id, '_zoho_lead_created', true)) {
            return;
        }
        
        $user_info = get_userdata($user_id);
        
        // Ensure we have a user object
        if (!$user_info) {
            return;
        }

        $first_name = $user_info->first_name ?: '';
        $last_name = $user_info->last_name ?: ($user_info->display_name ?: 'New User');
        $email = $user_info->user_email;
        
        // Get phone number from multiple possible sources with improved checks
        $phone = '';
        
        // 1. Check registration form fields (common plugins)
        $registration_fields = ['phone', 'billing_phone', 'mobile', 'telephone'];
        foreach ($registration_fields as $field) {
          if (isset($_POST[$field])) {
                $phone = sanitize_text_field($_POST[$field]);
                break;
            }
        }
        
        // 2. Check user meta if not found in POST
        if (empty($phone)) {
            $meta_fields = ['billing_phone', 'phone', 'mobile', 'telephone'];
            foreach ($meta_fields as $field) {
                $phone = get_user_meta($user_id, $field, true);
                if (!empty($phone)) {
                    break;
                }
            }
        }
        
        // Format phone number if it exists
        if ($phone) {
            $phone = preg_replace('/[^0-9]/', '', $phone); // Remove non-numeric characters
            if (strlen($phone) > 10) {
                $phone = substr($phone, -10); // Take last 10 digits
            }
        }

        $company = get_user_meta($user_id, 'billing_company', true) ?: get_bloginfo('name');

        // Construct lead data
        $lead_data = [
            'data' => [[
                'First_Name'  => $first_name,
                'Last_Name'   => $last_name,
                'Email'       => $email,
                'Phone'       => $phone ?: '', // Send empty if no phone found
                'Company'     => $company,
                'Lead_Source' => 'Website Registration',
                'Lead_Status' => 'New',
                'Description' => 'New user registered on website. Username: ' . $user_info->user_login . ' (ID: ' . $user_id . ')'
            ]]
        ];
        
        // Send the lead to Zoho CRM
        $response = $this->make_api_request('Leads', 'POST', $lead_data);
        
        // Mark user as processed if successful
        if (!is_wp_error($response)) {
            update_user_meta($user_id, '_zoho_lead_created', true);
        }
    }
    /**
     * Create a lead in Zoho when a product is added to the cart in WooCommerce.
     *
     * @param string $cart_item_key Unique key for the cart item.
     * @param int $product_id The product ID.
     * @param int $quantity The quantity of the product added.
     * @param int $variation_id The variation ID (if applicable).
     * @param array $variation Array of variation data.
     * @param array $cart_item_data Array of other cart item data.
     */
 public function create_lead_from_add_to_cart($cart_item_key, $product_id, $quantity, $variation_id, $variation, $cart_item_data) {
    // Only proceed if Zoho CRM is connected
    if (!get_option('zoho_access_token')) {
        return;
    }
    
    $product = wc_get_product($product_id);
    
    // If product is not found, or not a WooCommerce product, return
    if (!$product) {
        return;
    }

    $user_id = get_current_user_id();
    $first_name = '';
    $last_name = 'Guest User';
    $email = '';
    $phone = '';
    $company = get_bloginfo('name');

    if ($user_id) {
        // For logged-in users
        $user_info = get_userdata($user_id);
        if ($user_info) {
            $first_name = $user_info->first_name ?: '';
            $last_name = $user_info->last_name ?: ($user_info->display_name ?: 'Logged-in User');
            $email = $user_info->user_email;
            $phone = get_user_meta($user_id, 'billing_phone', true) ?: '';
            $company = get_user_meta($user_id, 'billing_company', true) ?: get_bloginfo('name');
        }
    } else {
        // For guests, try to get email/phone from session if available
        $session_data = WC()->session->get('customer');
        if ($session_data) {
            $email = $session_data['email'] ?? '';
            $phone = $session_data['phone'] ?? '';
        }
    }
    
    $product_name = $product->get_name();
    $product_price = $product->get_price();
    $product_url = get_permalink($product_id);
    
    // Get currency based on user's location
    $countrycode = function_exists('SLMS_IP_Info::get_ip_info') ? SLMS_IP_Info::get_ip_info() : 'US';
    $is_saarc = function_exists('SLMS_SAARC::is_saarc') && SLMS_SAARC::is_saarc($countrycode);
    $currency = $is_saarc ? 'INR' : 'USD';
    
    // Format price based on currency
    $formatted_price = ($currency == 'INR') ? '₹' . number_format($product_price, 2) : '$' . number_format($product_price, 2);

    // Construct lead data with product details
    $lead_data = [
        'data' => [[
            'First_Name'    => sanitize_text_field($first_name),
            'Last_Name'     => sanitize_text_field($last_name),
            'Email'         => sanitize_email($email),
            'Phone'         => preg_replace('/[^0-9]/', '', $phone),
            'Company'       => sanitize_text_field($company),
            'Lead_Source'   => 'Website Cart',
            'Lead_Status'   => 'Cart Activity',
            'Product_Name'  => sanitize_text_field($product_name),
            'Product_Price' => $product_price,
            'Currency'      => $currency,
            'Quantity'      => (int)$quantity,
            'Product_URL'   => esc_url_raw($product_url),
            'Description'   => sprintf(
                "%s added product to cart: %s\nPrice: %s\nQuantity: %d\nProduct URL: %s",
                $user_id ? 'Logged-in user' : 'Guest user',
                $product_name,
                $formatted_price,
                $quantity,
                $product_url
            )
        ]]
    ];
    
    // Send the lead to Zoho CRM
    $response = $this->make_api_request('Leads', 'POST', $lead_data);
    
    // Log the response for debugging
    if (is_wp_error($response)) {
        error_log('Zoho CRM Lead Creation Error: ' . $response->get_error_message());
    } else {
        $body = json_decode(wp_remote_retrieve_body($response), true);
        error_log('Zoho CRM Lead Creation Response: ' . print_r($body, true));
    }
}}
// Initialize the Zoho CRM Integration
new ZohoCRM_Integration();
// ---
## IP Information Handling

add_action('init', 'set_ip_info');
function set_ip_info() {
    if (strpos($_SERVER['REQUEST_URI'], '/wc-api/WC_Gateway_CCAvenue') === false) {
        $ip = get_client_ip_add(true);

        if (get_ip_add_info_data()) {
            return;
        }

        if (!is_user_logged_in()) {
            if (isset($_COOKIE['slms_ip_info'])) {
                $exist_ip_info = unserialize(wp_unslash($_COOKIE['slms_ip_info']));
                if (!empty($exist_ip_info)) {
                    return $exist_ip_info;
                }
            }
        }

        if (filter_var($ip, FILTER_VALIDATE_IP) === false) {
            $ipdat = @json_decode(file_get_contents("http://ip-api.com/json/"), true);
        } else {
            $ipdat = @json_decode(file_get_contents("http://ip-api.com/json/" . $ip), true);
        }

        $ip_info = (isset($ipdat['countryCode']) && !empty($ipdat['countryCode'])) 
            ? array('countryCode' => $ipdat['countryCode']) 
            : array('countryCode' => 'US');

        if (is_user_logged_in()) {
            update_user_meta(get_current_user_id(), 'slms_ip_info', $ip_info);
        } else {
            if (!isset($_COOKIE['slms_ip_info'])) {
                setcookie('slms_ip_info', serialize($ip_info), time() + 3600, '/');
                echo '<script type="text/javascript">
                    window.location.href = "' . esc_url_raw($_SERVER['REQUEST_URI']) . '";
                </script>';
                exit;
            }
        }
    }
}

function get_client_ip_add($deep_detect = false) {
    $ip = $_SERVER["REMOTE_ADDR"];
    if ($deep_detect) {
        if (isset($_SERVER['HTTP_X_FORWARDED_FOR']) && filter_var($_SERVER['HTTP_X_FORWARDED_FOR'], FILTER_VALIDATE_IP)) {
            $ip = $_SERVER['HTTP_X_FORWARDED_FOR'];
        }
        if (isset($_SERVER['HTTP_CLIENT_IP']) && filter_var($_SERVER['HTTP_CLIENT_IP'], FILTER_VALIDATE_IP)) {
            $ip = $_SERVER['HTTP_CLIENT_IP'];
        }

        if ($ip == '::1') {
            $ip = $_SERVER["REMOTE_ADDR"];
        }
    }
    return $ip;
}

function get_ip_add_info_data($purpose = 'countryCode') {
    if (is_user_logged_in()) {
        $ip_info = get_user_meta(get_current_user_id(), 'slms_ip_info', true);
        if (!empty($ip_info) && (isset($ip_info[$purpose]) && !empty($ip_info[$purpose]))) {
            return $ip_info[$purpose];
        }
    } else {
        if (isset($_COOKIE['slms_ip_info'])) {
            $ip_info = unserialize(wp_unslash($_COOKIE['slms_ip_info']));
            if (!empty($ip_info) && (isset($ip_info[$purpose]) && !empty($ip_info[$purpose]))) {
                return $ip_info[$purpose];
            }
        }
    }
    return false;
}

// ---
## Theme Styles

function enqueue_parent_styles() {
    wp_enqueue_style('parent-style', get_template_directory_uri() . '/style.css', array(), '4.5.0', true);
}
add_action('wp_enqueue_scripts', 'enqueue_parent_styles');

// ---
## Performance Improvements

function custom_heartbeat_settings($settings) {
    $settings['interval'] = 60;
    return $settings;
}
add_filter('heartbeat_settings', 'custom_heartbeat_settings');

function remove_admin_bar_comments() {
    global $wp_admin_bar;
    $wp_admin_bar->remove_menu('comments');
    $wp_admin_bar->remove_menu('stm_lms_settings');
    $wp_admin_bar->remove_menu('premium-addons');
    $wp_admin_bar->remove_menu('stm_option_options');
    $wp_admin_bar->remove_menu('admin-notification-popup');
    $wp_admin_bar->remove_menu('give-test-notice');
}
add_action('wp_before_admin_bar_render', 'remove_admin_bar_comments');

function add_async_attribute($tag, $handle) {
    if ($handle != 'jquery-core') {
        if (strpos($tag, 'text/javascript') !== false) {
            $tag = str_replace(' src', ' defer="defer" src', $tag);
        }

        if (strpos($tag, 'text/css') !== false) {
            $tag = str_replace(' rel', ' defer="defer" rel', $tag);
        }
    }
    return $tag;
}
// This filter was previously unhooked in your original code. If you intended to defer, uncomment this line:
// add_filter('script_loader_tag', 'add_async_attribute', 10, 2);
// add_filter('style_loader_tag', 'add_async_attribute', 10, 2);


function defer_fonts($urls) {
    if (is_admin()) {
        return $urls;
    }
    $font_list = array(
        '/wp-content/plugins/masterstudy-lms-learning-management-system/_core/libraries/nuxy/metaboxes/assets/vendors/trumbowyg/ctrumbowyg.css?ver=6.4.3',
        'https://fonts.googleapis.com/css?family=Roboto:400,700',
        'https://fonts.googleapis.com/css2?family=Open+Sans&display=swap',
    );

    foreach ($font_list as $font) {
        foreach ($urls as $key => $url) {
            if (strpos($url, $font) === 0) {
                unset($urls[$key]);
                $urls[] = $url;
                break;
            }
        }
    }
    return $urls;
}
// This filter was previously unhooked in your original code. If you intended to defer fonts, uncomment this line:
// add_filter('style_loader_src', 'defer_fonts', 9999);


add_filter('wpseo_robots', 'yoast_no_home_noindex', 999);
function yoast_no_home_noindex($string = "") {
    if (is_home() || is_front_page() || is_search()) {
        $string = "index,follow";
    }
    return $string;
}

class WP_HTML_Compression {
    protected $compress_css = true;
    protected $compress_js = true;
    protected $info_comment = true;
    protected $remove_comments = true;
    protected $html;

    public function __construct($html) {
        if (!empty($html)) {
            $this->parseHTML($html);
        }
    }

    public function __toString() {
        return $this->html;
    }

    protected function bottomComment($raw, $compressed) {
        $raw = strlen($raw);
        $compressed = strlen($compressed);
        $savings = ($raw - $compressed) / $raw * 100;
        $savings = round($savings, 2);
        return '';
    }

    protected function minifyHTML($html) {
        $pattern = '/<(?<script>script).*?<\/script\s*>|<(?<style>style).*?<\/style\s*>|<!(?<comment>--).*?-->|<(?<tag>[\/\w.:-]*)(?:".*?"|\'.*?\'|[^\'">]+)*>|(?<text>((<[^!\/\w.:-])?[^<]*)+)|/si';
        preg_match_all($pattern, $html, $matches, PREG_SET_ORDER);
        $overriding = false;
        $raw_tag = false;
        $html = '';
        
        foreach ($matches as $token) {
            $tag = (isset($token['tag'])) ? strtolower($token['tag']) : null;
            $content = $token[0];

            if (is_null($tag)) {
                if (!empty($token['script'])) {
                    $strip = $this->compress_js;
                } else if (!empty($token['style'])) {
                    $strip = $this->compress_css;
                } else if ($content == '') {
                    $overriding = !$overriding;
                    continue;
                } else if ($this->remove_comments) {
                    if (!$overriding && $raw_tag != 'textarea') {
                        $content = preg_replace('/).)*-->/s', '', $content);
                    }
                }
            } else {
                if ($tag == 'pre' || $tag == 'textarea') {
                    $raw_tag = $tag;
                } else if ($tag == '/pre' || $tag == '/textarea') {
                    $raw_tag = false;
                } else {
                    if ($raw_tag || $overriding) {
                        $strip = false;
                    } else {
                        $strip = true;
                        $content = preg_replace('/(\s+)(\w++(?<!\baction|\balt|\bcontent|\bsrc)="")/', '$1', $content);
                        $content = str_replace(' />', '/>', $content);
                    }
                }
            }

            if ($strip) {
                $content = $this->removeWhiteSpace($content);
            }

            $html .= $content;
        }

        return $html;
    }

    public function parseHTML($html) {
        $this->html = $this->minifyHTML($html);
        if ($this->info_comment) {
            $this->html .= "\n" . $this->bottomComment($html, $this->html);
        }
    }

    protected function removeWhiteSpace($str) {
        $str = str_replace("\t", ' ', $str);
        $str = str_replace("\n",  '', $str);
        $str = str_replace("\r",  '', $str);

        while (stristr($str, '  ')) {
            $str = str_replace('  ', ' ', $str);
        }

        return $str;
    }
}

function wp_html_compression_finish($html) {
    return new WP_HTML_Compression($html);
}

function wp_html_compression_start() {
    ob_start('wp_html_compression_finish');
}
// This was unhooked in your original code. If you want HTML compression, uncomment the line below.
// add_action('get_header', 'wp_html_compression_start');


add_filter('style_loader_src', 'sdt_remove_ver_css_js', 9999);
add_filter('script_loader_src', 'sdt_remove_ver_css_js', 9999);

function sdt_remove_ver_css_js($src) {
    if (strpos($src, 'ver='))
        $src = remove_query_arg('ver', $src);
    return $src;
}

add_action('wp_enqueue_scripts', 'dregister_scripts');
function dregister_scripts() {
    if (is_front_page()) {
        wp_deregister_script('comment-reply');
        wp_deregister_script('wp-embed');
    }
}

function add_preconnect_link() {
    echo '<link rel="preconnect" href="https://fonts.gstatic.com/" crossorigin>';
}
add_action('wp_head', 'add_preconnect_link', 1);

// ---
## Repeatable Meta Box for Events

function Repeatable_meta_box_display() {
    global $post;
    $gpminvoice_group = get_post_meta($post->ID, 'eventdata_group', true);
    wp_nonce_field('repeatable_meta_box_nonce', 'repeatable_meta_box_nonce');
    ?>
    <script type="text/javascript">
        jQuery(document).ready(function($) {
            $('#add-custom-row').on('click', function() {
                var row = $('.empty-row.screen-reader-text').clone(true);
                row.removeClass('empty-row screen-reader-text');
                row.insertAfter('#repeatable-fieldset-one').last();
                return false;
            });

            $('.remove-row').on('click', function() {
                $(this).parents('li').remove();
                return false;
            });
        });
    </script>
    <ul id="repeatable-fieldset-one" width="100%">
        <?php
        if ($gpminvoice_group) :
            foreach ($gpminvoice_group as $field) {
        ?>
                <li>
                    <div>
                        <input type="text" placeholder="Event Name" name="event_name[]" value="<?php if ($field['event_name'] != '') echo esc_attr($field['event_name']); ?>" />
                    </div> </br>
                    <div>
                        <input type="text" placeholder="Price in INR" name="price_inr[]" value="<?php if ($field['price_inr'] != '') echo esc_attr($field['price_inr']); ?>" />
                    </div> </br>
                    <div>
                        <input type="text" placeholder="Price in USD" name="price_usd[]" value="<?php if ($field['price_usd'] != '') echo esc_attr($field['price_usd']); ?>" />
                    </div> </br>
                    <div><a class="button remove-row" href="#">-</a></div>
                </li>
            <?php }
        else :
            ?>
            <li>
                <div>
                    <input type="text" placeholder="Event Name" name="event_name[]" />
                </div>
                <div>
                    <input type="text" placeholder="Price in INR" name="price_inr[]" />
                </div>
                <div>
                    <input type="text" placeholder="Price in USD" name="price_usd[]" />
                </div>
                <div><a class="button cmb-remove-row-button button-disabled" href="#">-</a></div>
            </li>
        <?php endif; ?>

        <li class="empty-row screen-reader-text">
            <div>
                <input type="text" placeholder="Event Name" name="event_name[]" />
            </div>
            <div>
                <input type="text" placeholder="Price in INR" name="price_inr[]" />
            </div>
            <div>
                <input type="text" placeholder="Price in USD" name="price_usd[]" />
            </div>
            <div><a class="button remove-row" href="#">-</a></div>
        </li>
    </ul>
    <p><a id="add-custom-row" class="button" href="#">Add +</a></p>
    <?php
}

add_action('save_post', 'custom_repeatable_meta_box_save');
function custom_repeatable_meta_box_save($post_id) {
    if (!isset($_POST['repeatable_meta_box_nonce']) ||
        !wp_verify_nonce($_POST['repeatable_meta_box_nonce'], 'repeatable_meta_box_nonce')) {
        return;
    }

    if (!current_user_can('edit_post', $post_id)) {
        return;
    }

    $old = get_post_meta($post_id, 'eventdata_group', true);
    $new = array();
    $events = array_values(array_filter($_POST['event_name']));
    $priceINR = array_values(array_filter($_POST['price_inr']));
    $priceUSD = array_values(array_filter($_POST['price_usd']));

    $count = count($events);
    for ($i = 0; $i < $count; $i++) {
        if ($events[$i] != '') :
            $new[$i]['event_name'] = stripslashes(strip_tags($events[$i]));
            $new[$i]['price_inr'] = stripslashes($priceINR[$i]);
            $new[$i]['price_usd'] = stripslashes($priceUSD[$i]);
        endif;
    }

    if (!empty($new) && $new != $old) {
        update_post_meta($post_id, 'eventdata_group', $new);
    } elseif (empty($new) && $old) {
        delete_post_meta($post_id, 'eventdata_group', $old);
    }
}

function disable_wp_mail() {
    return false;
}
// This was unhooked in your original code. If you intend to disable wp_mail, uncomment the line below.
// add_filter('pre_wp_mail', 'disable_wp_mail', 10, 0);

function templ_disable_emails() {
    return false;
}
// This was unhooked in your original code. If you intend to disable templ emails, uncomment the line below.
// add_filter('bp_email_set_content_type', 'templ_disable_emails');


// ---
## Topic Tag Taxonomy Custom Fields

add_action('topic-tag_add_form_fields', 'topics_add_term_fields');
function topics_add_term_fields($taxonomy) {
    $parent_categories = get_terms([
        'taxonomy' => $taxonomy,
        'hide_empty' => false,
    ]);
    ?>
    <div class="form-field">
        <div class="form-field term-parent-wrap">
            <label for="parent">Parent category</label>
            <select name="parent_tag" id="parent" class="postform" aria-describedby="parent-description">
                <option value="-1">None</option>
                <?php foreach ($parent_categories as $catgs) { ?>
                    <option class="level-0" value="<?php echo $catgs->term_id; ?>"><?php echo $catgs->name; ?></option>
                <?php } ?>
            </select>
        </div>
    </div>
    <?php
}

add_action('topic-tag_edit_form_fields', 'topic_edit_term_fields', 10, 2);
function topic_edit_term_fields($term, $taxonomy) {
    $parent_categories = get_terms([
        'taxonomy' => $taxonomy,
        'hide_empty' => false,
    ]);
    $parent_tag = get_term_meta($term->term_id, 'parent_tag', true);
    ?>
    <tr class="form-field">
        <th><label for="parent">Parent category</label></th>
        <td>
            <select name="parent_tag" id="parent" class="postform" aria-describedby="parent-description">
                <option value="-1">None</option>
                <?php foreach ($parent_categories as $catgs) { ?>
                    <option class="level-0" <?php if (esc_attr($parent_tag) == $catgs->term_id) {
                                                echo "selected";
                                            } ?> value="<?php echo $catgs->term_id; ?>"><?php echo $catgs->name; ?></option>
                <?php } ?>
            </select>
        </td>
    </tr>
    <?php
}

add_action('created_topic-tag', 'topics_save_term_fields');
add_action('edited_topic-tag', 'topics_save_term_fields');
function topics_save_term_fields($term_id) {
    $add_parent_tag = update_term_meta(
        $term_id,
        'parent_tag',
        sanitize_text_field($_POST['parent_tag'])
    );

    if ($add_parent_tag && $_POST['parent_tag'] == "-1") {
        update_term_meta(
            $term_id,
            'is_main_parent',
            '0'
        );
    }
}

// ---
## Session Handling

function register_my_session() {
    if (!session_id()) {
        session_start();
    }
}
add_action('init', 'register_my_session');

add_action('user_register', 'registration_save', 10, 1);
function registration_save($user_id) {
    if (!session_id()) {
        session_start();
    }
    $_SESSION['user_registered'] = true;
}

function clear_session_on_logout() {
    unset($_SESSION['user_registered']);
    ?>
    <script>
        setTimeout(function() {
            localStorage.removeItem("coupon_popup");
        }, 1000);
    </script>
    <?php
}
add_action('wp_logout', 'clear_session_on_logout');

function users_last_login() {
    $userinfo = wp_get_current_user();
    delete_user_meta($userinfo->ID, 'guest_check');
}
add_action('clear_auth_cookie', 'users_last_login', 10);

// ---
## Custom JavaScript

add_action('wp_footer', 'child_custom_js');
function child_custom_js() {
    ?>
    <script>
        jQuery(document).ready(function() {
            setTimeout(function() {
                jQuery("ul.products .add-to-cart").click(function() {
                    jQuery(this).removeClass("add-to-cart");
                });
            }, 1000);

            jQuery(".minus_icon").on("click", function() {
                var $clickedIcon = jQuery(this);

                if ($clickedIcon.hasClass("minus_icon")) {
                    $clickedIcon.text("+");
                    $clickedIcon.parent("div").siblings(".sub-category-ul").hide();
                    $clickedIcon.removeClass("minus_icon").addClass("plus_icon");
                } else {
                    $clickedIcon.text("-");
                    $clickedIcon.parent("div").siblings(".sub-category-ul").show();
                    $clickedIcon.removeClass("plus_icon").addClass("minus_icon");
                }
            });

            jQuery(".topic_minus_icon").on("click", function() {
                var $clickedIcon = jQuery(this);

                if ($clickedIcon.hasClass("topic_minus_icon")) {
                    $clickedIcon.text("+");
                    $clickedIcon.parent("div").siblings(".topic-list").hide();
                    $clickedIcon.removeClass("topic_minus_icon").addClass("topic_plus_icon");
                } else {
                    $clickedIcon.text("-");
                    $clickedIcon.parent("div").siblings(".topic-list").show();
                    $clickedIcon.removeClass("topic_plus_icon").addClass("topic_minus_icon");
                }
            });

            jQuery(document.body).on('updated_cart_totals', function() {
                location.reload(true);
            });

            setTimeout(function() {
                jQuery('#exampleModalLong').on('hidden.bs.modal', function(e) {
                    var iframeSrc = jQuery('.slms-video-popup iframe').attr('src');
                    jQuery('.slms-video-popup iframe').attr('src', '');
                    jQuery('.slms-video-popup iframe').attr('src', iframeSrc);
                });
            }, 1000);

            jQuery(document).ready(function() {
                var screenHeight = jQuery(window).height();
                jQuery(window).scroll(function() {
                    var scrollTop = jQuery(window).scrollTop();
                    if (scrollTop >= 400) {
                        jQuery('#vedanta-fixed-box').addClass("ved_landing_col_fixed");
                    } else {
                        jQuery('#vedanta-fixed-box').removeClass("ved_landing_col_fixed");
                    }
                });
            });
        });
    </script>
    <?php
}

// ---
## WooCommerce Customizations

add_filter('woocommerce_add_to_cart_error', 'custom_add_to_cart_error_message', 10, 2);
function custom_add_to_cart_error_message($error, $product) {
    $product_name = $product->get_name();
    $stock_quantity = $product->get_stock_quantity();
    $cart_quantity = WC()->cart->get_cart_item_quantities();
    $available_stock = $stock_quantity - (isset($cart_quantity[$product->get_id()]) ? $cart_quantity[$product->get_id()] : 0);

    if ($available_stock <= 0) {
        $error = '<div class="custom-error-message">You cannot add that amount to the cart — we have ' . $stock_quantity . ' in stock, and you already have ' . (isset($cart_quantity[$product->get_id()]) ? $cart_quantity[$product->get_id()] : 0) . ' in your cart.</div>';
    }

    return $error;
}

function custom_bbpress_rewrite_rules() {
    add_rewrite_rule(
        '^forums/([^/]+)/([^/]+)/?$',
        'index.php?forum=$matches[1]&topic=$matches[2]',
        'top'
    );
}
add_action('init', 'custom_bbpress_rewrite_rules');

function custom_bbpress_permalink($post_link, $post) {
    if (is_object($post) && $post->post_type == 'topic') {
        $terms = get_the_terms($post->ID, 'forum');
        if ($terms && !is_wp_error($terms)) {
            $forum_slug = array_shift($terms)->slug;
            $post_link = home_url("/forums/$forum_slug/" . $post->post_name . '/');
        }
    }
    return $post_link;
}
add_filter('post_type_link', 'custom_bbpress_permalink', 10, 2);

include_once('custom_elementor_shortcodes.php');

function mini_cart_modify_menu_item_title($title, $item) {
    if ($item->classes && in_array('mini-cart', $item->classes)) {
        $cart_total_items = WC()->cart->get_cart_contents_count();
        if ($cart_total_items != '0') {
            $title .= '<span class="custom-icon">' . $cart_total_items . '</span>';
        }
    }
    return $title;
}
add_filter('nav_menu_item_title', 'mini_cart_modify_menu_item_title', 10, 2);

add_action('template_redirect', 'custom_page_redirect');
function custom_page_redirect() {
    // Corrected the call to create_log_file to only pass the message
    create_log_file("custom_page_redirect method in ms-child functions.php executed."); 
    if ($_SERVER['REQUEST_URI'] === '/vvc-bg' || $_SERVER['REQUEST_URI'] === '/vvc-bg/') {
        wp_redirect('https://courses.chinfo.org/allcourses/vvc-bg/');
        exit();
    }
    
    if (!is_user_logged_in()) {
        if (is_page('vsc')) {
            wp_redirect('/all-courses/vedanta-sadhaka-course-2024/');
            exit();
        }
    }
}

add_action('woocommerce_thankyou', 'assign_email_to_event_coupon', 10, 1);
function assign_email_to_event_coupon($order_id) {
    global $wpdb;
    global $post; // $post is typically not globally available in this hook, but if you rely on it elsewhere, ensure it's set correctly.
    if (!$order_id) {
        return;
    }

    $coupon_id = '635946';
    $order = wc_get_order($order_id);
    if (!$order) {
        return; // Ensure order object is valid
    }
    $order_data = $order->get_data();
    $order_items = $order->get_items();
    $order_total = $order->get_total();
    $user_id = $order->get_user_id();
    $user_info = get_userdata($user_id);
    $user_email = $user_info ? $user_info->user_email : ''; // Handle case where user_info might be null
    $user_name = $user_info ? $user_info->display_name : '';

    if (empty($user_email) || !is_email($user_email)) {
        $user_email = $order->get_billing_email();
    }

    foreach ($order_items as $item_id => $item) {
        $product_id = $item->get_product_id();
        $product_name = $item->get_name();
        $quantity = $item->get_quantity();
        $subtotal = $item->get_subtotal();

        if ($product_id == '634076') {
            $user_emails = get_post_meta($coupon_id, 'customer_email', true);

            if (empty($user_emails) || !is_array($user_emails)) { // Ensure it's an array
                $emails_array = array();
            } else {
                $emails_array = $user_emails;
            }

            if (!in_array($user_email, $emails_array) && !empty($user_email)) { // Add check for empty email
                $emails_array[] = $user_email;
            }
            // No need to serialize/unserialize for update_post_meta with an array
            update_post_meta($coupon_id, 'customer_email', $emails_array);
        }
    }
}

function custom_replace_jquery() {
    wp_deregister_script('jspdf');
    wp_register_script('jspdf', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.4.0/jspdf.umd.min.js', array(), null, true);
}
add_action('wp_enqueue_scripts', 'custom_replace_jquery');

add_shortcode('related_products_data', 'related_products_data');
function related_products_data() {
    ?>
    <ul class="stm_product_list_widget widget_woo_stm_style_2">
        <h3>Popular Titles</h3><br>
        <?php
        // Assuming SLMS_IP_Info and SLMS_SAARC classes exist and are loaded.
        // If not, you might need to include their definitions or adjust this logic.
        $countrycode = function_exists('SLMS_IP_Info::get_ip_info') ? SLMS_IP_Info::get_ip_info() : 'US';
        if (!function_exists('SLMS_SAARC::is_saarc') || !SLMS_SAARC::is_saarc($countrycode)) {
            $currency = 'USD';
            $new_currency_symbol = '$';
        } else {
            $currency = 'INR';
            $new_currency_symbol = '₹';
        }
        $query_args = array(
            'posts_per_page' => 5,
            'post_status'    => 'publish',
            'post_type'      => 'product',
            'orderby'        => 'rand',
            'meta_query'     => array(
                'relation' => 'AND',
                array(
                    'key'     => 'stm_lms_product_id',
                    'compare' => 'NOT EXISTS',
                ),
                array(
                    'key'     => '_visibility',
                    'value'   => 'hidden',
                    'compare' => '!=',
                ),
            ),
        );
        $r = new WP_Query($query_args);
        while ($r->have_posts()) :
            $r->the_post();
            $product_id = get_the_ID();
            $product = wc_get_product($product_id);

            if ($currency ==  'INR') {
                $regular_price = get_post_meta($product_id, '_regular_price', true);
                $sale_price = get_post_meta($product_id, '_sale_price', true);
            } else {
                $regular_price = get_post_meta($product_id, '_regular_price_' . $currency, true);
                $sale_price = get_post_meta($product_id, '_sale_price_' . $currency, true);
            }

            if (!empty($sale_price)) {
                $price_html = '<del>' . wc_price($regular_price, array('currency' =>  $currency)) . '</del> ' .
                    '<ins>' . wc_price($sale_price, array('currency' =>  $currency)) . '</ins>';
            } else {
                $price_html = wc_price($regular_price, array('currency' =>  $currency));
            }
        ?>
            <li>
                <a href="<?php the_permalink(); ?>">
                    <?php the_post_thumbnail('img-75-75'); ?>
                    <div class="meta">
                        <div class="title h5"><?php echo esc_html(stm_lms_minimize_word(get_the_title(), 35)); ?></div>
                        <div data-id="<?php echo $product_id; ?>" class="stm_featured_product_price">
                            <div>
                                <?php echo $price_html; ?>
                            </div>
                        </div>
                        <div class="expert"></div>
                    </div>
                </a>
            </li>
        <?php endwhile;
        wp_reset_postdata(); ?>
    </ul>
    <?php
}

function create_log_file($message) {
    $log_file_prefix = 'Custom_log';
    $log_dir_path = WP_CONTENT_DIR . '/logs';
    if (!file_exists($log_dir_path)) {
        mkdir($log_dir_path, 0755, true);
    }

    $log_file_path = $log_dir_path . '/' . $log_file_prefix . '_' . date('Y-m-d') . '.log';
    date_default_timezone_set('Asia/Kolkata'); // Set timezone to Kolkata
    $formatted_time = date("Y-m-d H:i:s") . ' IST';
    $log_message = $formatted_time . ' - ' . $message . "\n";
    error_log($log_message, 3, $log_file_path);
}

add_filter('woocommerce_product_add_to_cart_text', 'change_read_more_to_sold_out', 10, 2);
function change_read_more_to_sold_out($text, $product) {
    if (!$product->is_in_stock()) {
        $text = __('Sold Out', 'woocommerce');
    }
    return $text;
}

function exclude_uncategorized_from_shop_filter($terms, $taxonomies, $args) {
    if ('product_cat' === $taxonomies[0]) {
        foreach ($terms as $key => $term) {
            if ('uncategorized' === $term->slug) {
                unset($terms[$key]);
            }
        }
    }
    return $terms;
}
add_filter('get_terms', 'exclude_uncategorized_from_shop_filter', 10, 3);

add_action('init', 'get_cart_user_data');
function get_cart_user_data() {
    global $wpdb;

    if (isset($_REQUEST['cart_items'])) {
        $results = $wpdb->get_results("
            SELECT 
                *
            FROM {$wpdb->prefix}woocommerce_sessions
        "); 

        $users_with_items_in_cart = []; 
        
        foreach ($results as $result) {
            $session_data = maybe_unserialize($result->session_value); 

            if (isset($session_data['cart']) && !empty($session_data['cart'])) {
                $cart_data = maybe_unserialize($session_data['cart']);

                if (is_array($cart_data) && count($cart_data) > 0) {
                    $user_data = isset($session_data['customer']) ? $session_data['customer'] : null;

                    if ($user_data && isset($user_data['id'])) {
                        $users_with_items_in_cart[] = [
                            'user_id' => $user_data['id'],
                            'session_key' => $result->session_key, 
                            'cart' => $cart_data,
                        ];
                    } else {
                        $users_with_items_in_cart[] = [
                            'session_key' => $result->session_key, 
                            'cart' => $cart_data,
                        ];
                    }
                }
            }
        }

        echo '<h2>Users with items in their cart</h2>';
        echo '<table border="1" cellpadding="10" cellspacing="0" style="border-collapse: collapse;">';
        echo '<thead><tr><th>User Email</th><th>Cart Items</th></tr></thead>';
        echo '<tbody>';

        foreach ($users_with_items_in_cart as $user) {
            $user_id_from_session_key = $user['session_key']; // session_key is often the user ID if logged in
            $user_info = get_userdata($user_id_from_session_key);
            $user_email = isset($user_info->user_email) ? $user_info->user_email : 'Guest Session (ID: ' . $user_id_from_session_key . ')'; // Label for guest

            echo '<tr>';
            echo '<td>' . esc_html($user_email) . '</td>';
            echo '<td>';

            if (isset($user['cart']) && is_array($user['cart']) && count($user['cart']) > 0) {
                $cart_items = [];
                foreach ($user['cart'] as $cart_item_key => $cart_item) {
                    $product_id = isset($cart_item['product_id']) ? $cart_item['product_id'] : '';
                    $quantity = isset($cart_item['quantity']) ? $cart_item['quantity'] : 0;
                    $product = wc_get_product($product_id);
                    $product_name = $product ? $product->get_name() : 'Unknown Product (ID: ' . $product_id . ')';
                    $cart_items[] = "Product: " . esc_html($product_name) . ", Quantity: " . esc_html($quantity);
                }
                echo implode('<br>', $cart_items);
            } else {
                echo 'No items in the cart';
            }

            echo '</td>';
            echo '</tr>';
        }

        echo '</tbody>';
        echo '</table>';
        exit();
    }
}