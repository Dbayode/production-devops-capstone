import {
  createElement as h,
  useState,
  useEffect,
  useRef
} from 'react'

import {
  ShoppingBag,
  Plus,
  Minus,
  X,
  Search,
  Laptop,
  Mouse,
  Keyboard,
  Monitor,
  Cable,
  Package
} from 'lucide-react'

import { getProducts } from './services/api.js'
import { clamp, selection, summary } from './basket.mjs'
import Checkout from './components/Checkout.jsx'

import './store.css'

// Local storage configuration
const key = 'techmart.basket.v1'

// Currency formatting
const money = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP'
})

// Retrieve previously saved basket
function readCart() {
  try {
    const data = JSON.parse(localStorage.getItem(key))

    if (
      data &&
      typeof data === 'object' &&
      !Array.isArray(data)
    ) {
      return data
    }
  } catch {
    // Continue without saved basket
  }

  return {}
}

// Assign product-specific icons
function art(name) {
  const [Icon, bg] = [
    [/laptop/i, Laptop, '#dfeaff'],
    [/mouse/i, Mouse, '#ffe3d0'],
    [/keyboard/i, Keyboard, '#d6f4e8'],
    [/monitor/i, Monitor, '#ece2ff'],
    [/dock/i, Cable, '#fff0be']
  ].find(([re]) => re.test(name))?.slice(1)
    || [Package, '#eee']

  return h(
    'div',
    {
      className: 'illustration',
      style: { background: bg }
    },
    h(Icon, {
      size: 84,
      strokeWidth: 1.25
    })
  )
}

// Main storefront component
export default function Store() {

  // Product states
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading')
  const [attempt, retry] = useState(0)

  // Search and filtering states
  const [query, search] = useState('')
  const [max, limit] = useState('')
  const [sort, order] = useState('')

  // Shopping basket state
  const [cart, setCart] = useState(readCart)

  // Checkout states
  const [checkout, setCheckout] = useState(false)
  const [confirmation, setConfirmation] = useState(null)

  // Basket dialog reference
  const dialog = useRef(null)

  // Retrieve products from backend
  useEffect(() => {
    let active = true

    getProducts()
      .then(data => {
        if (!Array.isArray(data)) {
          throw Error('Expected product list')
        }

        if (active) {
          setItems(data)
          setStatus('ready')
        }
      })
      .catch(() => {
        if (active) {
          setStatus('error')
        }
      })

    return () => {
      active = false
    }
  }, [attempt])

  // Save shopping basket to browser storage
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(cart))
    } catch {
      // Continue with session-only basket
    }
  }, [cart])

  // Calculate shopping basket details
  const { lines, count, pennies } = summary(items, cart)

  // Apply search and filtering
  const shown = selection(items, query, max, sort)

  // Update product quantity
  function change(product, amount) {
    setCart(old => ({
      ...old,
      [product.id]: clamp(
        clamp(old[product.id], product.stock) + amount,
        product.stock
      )
    }))
  }

  // Reusable button component
  const button = (
    label,
    action,
    child,
    disabled = false
  ) => h(
    'button',
    {
      type: 'button',
      'aria-label': label,
      onClick: action,
      disabled
    },
    child
  )

  // Reset product filters
  const reset = () => {
    search('')
    limit('')
    order('')
  }

  // Handle successful order
  function orderSuccess(confirmedOrder) {
    setConfirmation(confirmedOrder)

    // Clear shopping basket
    setCart({})

    // Close checkout
    setCheckout(false)

    // Close shopping basket dialog
    dialog.current?.close()

    // Refresh product information
    setItems([])
    setStatus('loading')
    retry(value => value + 1)

    // Return customer to top of page
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // Open basket
  function openBasket() {
    setCheckout(false)
    dialog.current?.showModal()
  }

  // Close basket
  function closeBasket() {
    setCheckout(false)
    dialog.current?.close()
  }

  // Render application
  return h(
    'div',
    { className: 'tm' },

    // Navigation bar
    h(
      'header',
      null,

      h(
        'strong',
        null,
        h(ShoppingBag),
        'TechMart'
      ),

      button(
        'Open basket, ' + count + ' items',
        openBasket,
        'Basket · ' + count
      )
    ),

    // Main application content
    h(
      'main',
      null,

      // Order confirmation
      confirmation && h(
        'div',
        {
          className: 'order-success',
          role: 'status'
        },

        h(
          'h2',
          null,
          'Order placed successfully!'
        ),

        h(
          'p',
          null,
          'Thank you for shopping with TechMart.'
        ),

        h(
          'p',
          null,
          'Order reference: #' + confirmation.id
        ),

        h(
          'p',
          null,
          'Order total: ' +
          money.format(Number(confirmation.total_amount))
        ),

        h(
          'p',
          null,
          'Status: ' + confirmation.status
        ),

        h(
          'p',
          null,
          'This is a demonstration order. No payment was taken.'
        ),

        button(
          'Dismiss confirmation',
          () => setConfirmation(null),
          'Dismiss'
        )
      ),

      // Hero section
      h(
        'section',
        null,

        h(
          'small',
          null,
          'TECHMART / DESK ESSENTIALS'
        ),

        h(
          'h1',
          null,
          'Build your workspace.'
        ),

        h(
          'p',
          null,
          'Computers, displays and accessories for your desk.'
        )
      ),

      // Search and filtering controls
      h(
        'div',
        { className: 'tools' },

        // Search field
        h(
          'label',
          null,

          h(Search, { size: 18 }),

          h('input', {
            type: 'search',
            placeholder: 'Search products',
            'aria-label': 'Search products',
            value: query,
            onChange: e => search(e.target.value)
          })
        ),

        // Maximum price filter
        h('input', {
          type: 'number',
          min: 0,
          step: 0.01,
          placeholder: 'Max price (£)',
          'aria-label': 'Maximum price in pounds',
          value: max,
          onChange: e => limit(e.target.value)
        }),

        // Product sorting
        h(
          'select',
          {
            'aria-label': 'Sort by price',
            value: sort,
            onChange: e => order(e.target.value)
          },

          ...[
            ['', 'Featured'],
            ['1', 'Price: low to high'],
            ['-1', 'Price: high to low']
          ].map(([value, title]) =>
            h(
              'option',
              { key: value, value },
              title
            )
          )
        ),

        // Reset filter button
        button(
          'Clear filters',
          reset,
          'Reset'
        )
      ),

      // Application loading and error states
      status === 'loading'
        ? h('p', null, 'Loading products…')

        : status === 'error'
          ? h(
              'p',
              { role: 'alert' },

              'Could not load the catalogue. ',

              button(
                'Retry',
                () => {
                  setStatus('loading')
                  retry(value => value + 1)
                },
                'Retry'
              )
            )

          : h(
              'h2',
              { 'aria-live': 'polite' },

              shown.length
                ? 'Products (' + shown.length + ')'
                : 'No matching products'
            ),

      // Product catalogue
      h(
        'div',
        { className: 'grid' },

        ...shown.map(product => {

          const full =
            clamp(cart[product.id], product.stock)
            >= product.stock

          return h(
            'article',
            { key: product.id },

            // Product illustration
            art(product.name),

            // Product name
            h(
              'h3',
              null,
              product.name
            ),

            // Product price
            h(
              'b',
              null,
              money.format(product.price)
            ),

            // Product availability
            h(
              'p',
              null,

              product.stock
                ? product.stock + ' in stock'
                : 'Out of stock'
            ),

            // Add to basket button
            button(
              'Add ' + product.name,

              () => change(product, 1),

              !product.stock
                ? 'Sold out'
                : full
                  ? 'Stock limit reached'
                  : 'Add to basket',

              full
            )
          )
        })
      )
    ),

    // Shopping basket dialog
    h(
      'dialog',
      {
        ref: dialog,
        'aria-label': 'Shopping basket',
        onClose: () => setCheckout(false)
      },

      // Basket heading
      h(
        'div',
        { className: 'line' },

        h(
          'h2',
          null,
          checkout ? 'Checkout' : 'Your basket'
        ),

        button(
          'Close basket',
          closeBasket,
          h(X)
        )
      ),

      // Empty basket message
      !count && h(
        'p',
        null,
        'Your basket is empty.'
      ),

      // Individual shopping basket items
      ...lines.map(product =>
        h(
          'div',
          {
            key: product.id,
            className: 'line'
          },

          // Product name and total
          h(
            'div',
            null,

            product.name,

            h(
              'p',
              null,

              money.format(
                Math.round(product.price * 100)
                * product.qty / 100
              )
            )
          ),

          // Decrease quantity
          !checkout && button(
            'Decrease ' + product.name,
            () => change(product, -1),
            h(Minus, { size: 16 })
          ),

          // Display quantity
          h(
            'span',
            null,
            checkout
              ? 'Qty: ' + product.qty
              : product.qty
          ),

          // Increase quantity
          !checkout && button(
            'Increase ' + product.name,
            () => change(product, 1),
            h(Plus, { size: 16 }),
            product.qty >= product.stock
          ),

          // Remove product
          !checkout && button(
            'Remove ' + product.name,
            () => change(product, -product.qty),
            h(X, { size: 16 })
          )
        )
      ),

      // Basket subtotal
      h(
        'h3',
        { 'aria-live': 'polite' },
        'Subtotal   ' + money.format(pennies / 100)
      ),

      // Proceed to checkout
      count > 0 && !checkout && button(
        'Proceed to checkout',
        () => setCheckout(true),
        'Proceed to checkout'
      ),

      // Checkout form
      count > 0 && checkout && h(
        Checkout,
        {
          lines,
          onSuccess: orderSuccess
        }
      ),

      // Return to basket
      checkout && button(
        'Back to basket',
        () => setCheckout(false),
        'Back to basket'
      ),

      // Continue shopping
      button(
        'Continue shopping',
        closeBasket,
        'Continue shopping'
      )
    )
  )
}
