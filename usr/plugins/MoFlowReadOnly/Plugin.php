<?php
namespace TypechoPlugin\MoFlowReadOnly;

use Typecho\Plugin\PluginInterface;
use Typecho\Widget\Helper\Form;

if (!defined('__TYPECHO_ROOT_DIR__')) {
    exit;
}

/**
 * 只读演示账号：把「能看」和「能改」彻底分开
 *
 * 后台页面的权限只决定「能不能打开」，拦不住表单提交 —— Typecho 的写操作
 * 全部提交到 /action/* 路由，那条路不经过 admin/common.php。这个插件挂在
 * index.php:begin（路由分发之前），把只读账号的所有写请求挡在落库之前。
 *
 * 启用方式：后台「插件」里启用本插件，并在 options 里设置
 * moflowReadonlyUser = 账号名（后台页面层的拦截也读这个值）。
 *
 * 只读账号可以是管理员组 —— 设置、外观、用户这些页面都能打开看，
 * 但保存时会被这里拦下，数据库不会被改动。
 *
 * @package MoFlowReadOnly
 * @author MoFlow
 * @version 1.0.0
 * @link https://github.com/WoamHuman/MoFlow
 */
class Plugin implements PluginInterface
{
    /** 403 页面（后台深色、无脚本） */
    private static function deny(string $title, string $detail): void
    {
        if (!headers_sent()) {
            header('HTTP/1.1 403 Forbidden', true, 403);
            header('Content-Type: text/html; charset=UTF-8');
        }
        echo '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">'
            . '<meta name="viewport" content="width=device-width,initial-scale=1">'
            . '<title>403 - ' . htmlspecialchars($title, ENT_QUOTES, 'UTF-8') . '</title>'
            . '<style>*{margin:0;padding:0;box-sizing:border-box}'
            . 'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;'
            . 'display:flex;align-items:center;justify-content:center;min-height:100vh;'
            . 'background:#0f1115;color:#8a8f98}.c{text-align:center;padding:2rem}'
            . '.code{font-size:5rem;font-weight:700;line-height:1;color:#2a2d34}'
            . '.msg{font-size:.95rem;margin-top:.75rem}.sub{font-size:.8rem;margin-top:.35rem;opacity:.65}'
            . '.back{display:inline-block;margin-top:2rem;padding:.5rem 1.25rem;text-decoration:none;'
            . 'font-size:.85rem;color:#d9dce1;background:#1a1d23;border:1px solid #262a31;border-radius:6px}'
            . '</style></head><body><div class="c"><div class="code">403</div>'
            . '<div class="msg">' . htmlspecialchars($title, ENT_QUOTES, 'UTF-8') . '</div>'
            . '<div class="sub">' . htmlspecialchars($detail, ENT_QUOTES, 'UTF-8') . '</div>'
            . '<a class="back" href="/admin/">返回后台</a></div></body></html>';
        exit;
    }

    public static function begin()
    {
        $options = \Widget\Options::alloc();
        $readonly = trim((string) ($options->moflowReadonlyUser ?? ''));
        if ($readonly === '') {
            return;
        }

        $user = \Widget\User::alloc();
        if (!$user->hasLogin() || $user->name !== $readonly) {
            return;
        }

        $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        $uri = (string) ($_SERVER['REQUEST_URI'] ?? '');

        // 退出登录放行，否则演示账号被锁在里面
        $isLogout = strpos($uri, '/action/logout') !== false;
        if ($isLogout) {
            return;
        }

        // 一切写请求：POST/PUT/PATCH/DELETE，以及所有 /action/ 路由（含 GET 触发的
        // 删除、审核、设为默认），全部挡在落库之前
        if ($method !== 'GET' && $method !== 'HEAD') {
            self::deny('演示账号只读，不能修改任何内容', '浏览不受影响，新增 / 编辑 / 删除 / 保存都被禁用');
        }

        if (strpos($uri, '/action/') !== false) {
            self::deny('演示账号只读，不能执行该操作', '浏览不受影响，新增 / 编辑 / 删除 / 保存都被禁用');
        }
    }

    public static function activate()
    {
        \Typecho\Plugin::factory('index.php')->begin = __CLASS__ . '::begin';
        \Typecho\Plugin::factory('admin/common.php')->begin = __CLASS__ . '::begin';
    }

    public static function deactivate()
    {
    }

    public static function config(Form $form)
    {
    }

    public static function personalConfig(Form $form)
    {
    }
}
